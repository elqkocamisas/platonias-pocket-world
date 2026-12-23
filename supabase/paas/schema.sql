-- Plataforma educativa multi-centro (PaaS).
-- Ejecutar en Lovable Cloud. No es una migración automática: este archivo es
-- el contrato de datos que debe aplicar Lovable antes de activar la UI PaaS.

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'tutor')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create table if not exists public.source_documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  storage_path text not null,
  status text not null default 'uploading'
    check (status in ('uploading', 'queued', 'analyzing', 'pending_audit', 'approved', 'rejected', 'failed', 'archived')),
  char_count integer not null default 0 check (char_count >= 0),
  error_message text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, sha256)
);

create table if not exists public.source_sections (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.source_documents(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  section_index integer not null check (section_index >= 0),
  heading text,
  text text not null,
  char_count integer not null check (char_count > 0),
  hash text not null,
  created_at timestamptz not null default now(),
  unique (document_id, section_index)
);

create table if not exists public.analysis_jobs (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.source_documents(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  section_id uuid not null references public.source_sections(id) on delete cascade,
  kind text not null check (kind in ('concepts', 'questions')),
  status text not null default 'queued'
    check (status in ('queued', 'running', 'done', 'failed', 'paused', 'cancelled')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  model text,
  prompt_version text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (document_id, section_id, kind)
);

create table if not exists public.analysis_concepts (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.source_documents(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  section_id uuid not null references public.source_sections(id) on delete cascade,
  label text not null,
  definition text not null,
  keywords text[] not null default '{}',
  importance integer not null check (importance between 1 and 3),
  citation text not null,
  created_at timestamptz not null default now(),
  unique (document_id, section_id, label)
);

create table if not exists public.analysis_questions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.source_documents(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  section_id uuid not null references public.source_sections(id) on delete cascade,
  concept_id uuid references public.analysis_concepts(id) on delete set null,
  prompt text not null,
  answer text not null,
  citation text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_reviews (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.source_documents(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete cascade,
  decision text not null check (decision in ('approved', 'rejected', 'reanalysis')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  document_id uuid references public.source_documents(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists tenant_members_user_idx on public.tenant_members(user_id);
create index if not exists source_documents_tenant_status_idx on public.source_documents(tenant_id, status, created_at desc);
create index if not exists source_documents_owner_idx on public.source_documents(owner_id, created_at desc);
create index if not exists source_sections_document_idx on public.source_sections(document_id, section_index);
create index if not exists analysis_jobs_document_status_idx on public.analysis_jobs(document_id, status, section_id);
create index if not exists analysis_concepts_document_idx on public.analysis_concepts(document_id, section_id);
create index if not exists analysis_questions_document_idx on public.analysis_questions(document_id, section_id);
create index if not exists audit_reviews_document_idx on public.audit_reviews(document_id, created_at desc);
create index if not exists audit_events_tenant_idx on public.audit_events(tenant_id, created_at desc);
create index if not exists audit_events_document_idx on public.audit_events(document_id, created_at desc);

-- La cuenta de administrador global es única. Si ya hubiera más de una,
-- el índice no se crea para no bloquear el despliegue; Lovable debe reducirlas.
do $$
begin
  if (select count(*) from public.user_roles where role = 'admin') <= 1 then
    create unique index if not exists user_roles_single_admin
      on public.user_roles ((role)) where role = 'admin';
  end if;
end;
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.has_role(auth.uid(), 'admin'), false);
$$;

create or replace function public.is_tenant_member(target_tenant uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
    or exists (
      select 1
      from public.tenant_members m
      where m.tenant_id = target_tenant
        and m.user_id = auth.uid()
    );
$$;

create or replace function public.can_write_source(target_document uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
    or exists (
      select 1
      from public.source_documents d
      where d.id = target_document
        and d.owner_id = auth.uid()
    );
$$;

create or replace function public.touch_platform_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tenants_touch_updated_at on public.tenants;
create trigger tenants_touch_updated_at
  before update on public.tenants
  for each row execute function public.touch_platform_updated_at();

drop trigger if exists source_documents_touch_updated_at on public.source_documents;
create trigger source_documents_touch_updated_at
  before update on public.source_documents
  for each row execute function public.touch_platform_updated_at();

drop trigger if exists analysis_jobs_touch_updated_at on public.analysis_jobs;
create trigger analysis_jobs_touch_updated_at
  before update on public.analysis_jobs
  for each row execute function public.touch_platform_updated_at();


create or replace function public.protect_source_audit_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('approved', 'rejected')
     and new.status is distinct from old.status
     and not public.is_platform_admin() then
    raise exception 'Solo el administrador global puede aprobar o rechazar una fuente.';
  end if;
  return new;
end;
$$;

drop trigger if exists source_documents_protect_audit on public.source_documents;
create trigger source_documents_protect_audit
  before update of status on public.source_documents
  for each row execute function public.protect_source_audit_status();

create or replace function public.audit_source_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into public.audit_events (tenant_id, document_id, actor_id, action, metadata)
    values (
      new.tenant_id,
      new.id,
      actor,
      'source.created',
      jsonb_build_object('name', new.name, 'status', new.status, 'sha256', new.sha256)
    );
  elsif new.status is distinct from old.status then
    insert into public.audit_events (tenant_id, document_id, actor_id, action, metadata)
    values (
      new.tenant_id,
      new.id,
      actor,
      'source.status_changed',
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists source_documents_audit_change on public.source_documents;
create trigger source_documents_audit_change
  after insert or update of status on public.source_documents
  for each row execute function public.audit_source_change();

alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;
alter table public.source_documents enable row level security;
alter table public.source_sections enable row level security;
alter table public.analysis_jobs enable row level security;
alter table public.analysis_concepts enable row level security;
alter table public.analysis_questions enable row level security;
alter table public.audit_reviews enable row level security;
alter table public.audit_events enable row level security;

drop policy if exists "tenants_select_member" on public.tenants;
create policy "tenants_select_member" on public.tenants
  for select to authenticated
  using (public.is_platform_admin() or public.is_tenant_member(id));

drop policy if exists "tenants_admin_write" on public.tenants;
create policy "tenants_admin_write" on public.tenants
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "tenant_members_select_member" on public.tenant_members;
create policy "tenant_members_select_member" on public.tenant_members
  for select to authenticated
  using (public.is_platform_admin() or user_id = auth.uid() or public.is_tenant_member(tenant_id));

drop policy if exists "tenant_members_admin_write" on public.tenant_members;
create policy "tenant_members_admin_write" on public.tenant_members
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "source_documents_select_member" on public.source_documents;
create policy "source_documents_select_member" on public.source_documents
  for select to authenticated
  using (public.is_platform_admin() or public.is_tenant_member(tenant_id));

drop policy if exists "source_documents_owner_insert" on public.source_documents;
create policy "source_documents_owner_insert" on public.source_documents
  for insert to authenticated
  with check (owner_id = auth.uid() and (public.is_tenant_member(tenant_id) or public.is_platform_admin()));

drop policy if exists "source_documents_owner_update" on public.source_documents;
create policy "source_documents_owner_update" on public.source_documents
  for update to authenticated
  using (public.is_platform_admin() or (owner_id = auth.uid() and public.is_tenant_member(tenant_id)))
  with check (public.is_platform_admin() or (owner_id = auth.uid() and public.is_tenant_member(tenant_id)));

drop policy if exists "source_documents_admin_delete" on public.source_documents;
create policy "source_documents_admin_delete" on public.source_documents
  for delete to authenticated
  using (public.is_platform_admin());

drop policy if exists "source_sections_select_member" on public.source_sections;
create policy "source_sections_select_member" on public.source_sections
  for select to authenticated
  using (public.is_platform_admin() or public.is_tenant_member(tenant_id));

drop policy if exists "source_sections_owner_write" on public.source_sections;
create policy "source_sections_owner_write" on public.source_sections
  for all to authenticated
  using (public.can_write_source(document_id))
  with check (public.can_write_source(document_id));

drop policy if exists "analysis_jobs_select_member" on public.analysis_jobs;
create policy "analysis_jobs_select_member" on public.analysis_jobs
  for select to authenticated
  using (public.is_platform_admin() or public.is_tenant_member(tenant_id));

drop policy if exists "analysis_jobs_owner_write" on public.analysis_jobs;
create policy "analysis_jobs_owner_write" on public.analysis_jobs
  for all to authenticated
  using (public.can_write_source(document_id))
  with check (public.can_write_source(document_id));

drop policy if exists "analysis_concepts_select_member" on public.analysis_concepts;
create policy "analysis_concepts_select_member" on public.analysis_concepts
  for select to authenticated
  using (public.is_platform_admin() or public.is_tenant_member(tenant_id));

drop policy if exists "analysis_concepts_owner_write" on public.analysis_concepts;
create policy "analysis_concepts_owner_write" on public.analysis_concepts
  for all to authenticated
  using (public.can_write_source(document_id))
  with check (public.can_write_source(document_id));

drop policy if exists "analysis_questions_select_member" on public.analysis_questions;
create policy "analysis_questions_select_member" on public.analysis_questions
  for select to authenticated
  using (public.is_platform_admin() or public.is_tenant_member(tenant_id));

drop policy if exists "analysis_questions_owner_write" on public.analysis_questions;
create policy "analysis_questions_owner_write" on public.analysis_questions
  for all to authenticated
  using (public.can_write_source(document_id))
  with check (public.can_write_source(document_id));

drop policy if exists "audit_reviews_select_member" on public.audit_reviews;
create policy "audit_reviews_select_member" on public.audit_reviews
  for select to authenticated
  using (public.is_platform_admin() or public.is_tenant_member(tenant_id));

drop policy if exists "audit_reviews_admin_write" on public.audit_reviews;
create policy "audit_reviews_admin_write" on public.audit_reviews
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "audit_events_select_member" on public.audit_events;
create policy "audit_events_select_member" on public.audit_events
  for select to authenticated
  using (public.is_platform_admin() or public.is_tenant_member(tenant_id));

drop policy if exists "audit_events_admin_insert" on public.audit_events;
create policy "audit_events_admin_insert" on public.audit_events
  for insert to authenticated
  with check (public.is_platform_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sources',
  'sources',
  false,
  20971520,
  array['application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'application/json', 'text/html']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "sources_storage_read" on storage.objects;
create policy "sources_storage_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'sources'
    and (
      public.is_platform_admin()
      or public.is_tenant_member(((storage.foldername(name))[1])::uuid)
    )
  );

drop policy if exists "sources_storage_insert" on storage.objects;
create policy "sources_storage_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'sources'
    and (
      public.is_platform_admin()
      or (
        public.is_tenant_member(((storage.foldername(name))[1])::uuid)
        and (storage.foldername(name))[2] = auth.uid()::text
      )
    )
  );

drop policy if exists "sources_storage_update" on storage.objects;
create policy "sources_storage_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'sources'
    and (
      public.is_platform_admin()
      or (
        public.is_tenant_member(((storage.foldername(name))[1])::uuid)
        and (storage.foldername(name))[2] = auth.uid()::text
      )
    )
  )
  with check (
    bucket_id = 'sources'
    and (
      public.is_platform_admin()
      or (
        public.is_tenant_member(((storage.foldername(name))[1])::uuid)
        and (storage.foldername(name))[2] = auth.uid()::text
      )
    )
  );

drop policy if exists "sources_storage_delete" on storage.objects;
create policy "sources_storage_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'sources' and public.is_platform_admin());

create or replace function public.platform_schema_status()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'tenants', to_regclass('public.tenants') is not null,
    'tenant_members', to_regclass('public.tenant_members') is not null,
    'source_documents', to_regclass('public.source_documents') is not null,
    'source_sections', to_regclass('public.source_sections') is not null,
    'analysis_jobs', to_regclass('public.analysis_jobs') is not null,
    'analysis_concepts', to_regclass('public.analysis_concepts') is not null,
    'analysis_questions', to_regclass('public.analysis_questions') is not null,
    'audit_reviews', to_regclass('public.audit_reviews') is not null,
    'audit_events', to_regclass('public.audit_events') is not null,
    'storage_bucket', exists (select 1 from storage.buckets where id = 'sources')
  );
$$;

grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.is_tenant_member(uuid) to authenticated;
grant execute on function public.can_write_source(uuid) to authenticated;
grant execute on function public.platform_schema_status() to authenticated;
