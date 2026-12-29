-- Flujo IO del alumno. Contrato de datos aditivo para Lovable Cloud.
-- En este repositorio "academy_id" del prompt equivale a "tenant_id".
-- No borra tablas, columnas, políticas ni datos existentes.
-- Lovable debe aplicar este archivo; no es una migración automática de drizzle.

-- 1. Identidad y pertenencia al centro ----------------------------------------

alter table public.profiles add column if not exists alias text;
alter table public.profiles add column if not exists last_seen_at timestamptz;

alter table public.tenants add column if not exists join_code text;

create unique index if not exists tenants_join_code_unique
  on public.tenants (join_code)
  where join_code is not null;

create or replace function public.join_tenant_by_code(target_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_tenant uuid;
begin
  if auth.uid() is null then
    raise exception 'Necesitas una sesión para unirte a un centro.';
  end if;

  select id into target_tenant
  from public.tenants
  where join_code = target_code
  limit 1;

  if target_tenant is null then
    raise exception 'El código de centro no es válido.';
  end if;

  insert into public.tenant_members (tenant_id, user_id, role)
  values (target_tenant, auth.uid(), 'student')
  on conflict (tenant_id, user_id) do nothing;

  return target_tenant;
end;
$$;

revoke execute on function public.join_tenant_by_code(text) from public, anon;
grant execute on function public.join_tenant_by_code(text) to authenticated;

-- 2. Biblioteca: reutilizar source_documents como library_items -----------------

alter table public.source_documents add column if not exists materia text;
alter table public.source_documents add column if not exists rama text;

-- 3. Sesiones y turnos ---------------------------------------------------------

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.source_documents(id) on delete set null,
  document_name text not null default '',
  materia text not null default 'General',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.study_sessions(id) on delete cascade,
  materia text not null default 'General',
  status text not null default 'collecting'
    check (status in ('collecting', 'generating', 'ready', 'in_progress', 'completed', 'failed')),
  turn_count integer not null default 0 check (turn_count between 0 and 40),
  generated_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);

create table if not exists public.dialog_turns (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.study_sessions(id) on delete cascade,
  exam_batch_id uuid references public.exam_batches(id) on delete set null,
  client_id text not null,
  position integer not null check (position > 0),
  question text not null,
  answer text not null,
  source_chunk_ids text[] not null default '{}',
  concept_tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (tenant_id, student_id, client_id),
  unique (session_id, position)
);

create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  batch_id uuid not null references public.exam_batches(id) on delete cascade,
  position integer not null check (position between 1 and 40),
  stem text not null,
  options jsonb not null check (jsonb_array_length(options) = 3),
  correct_index integer not null check (correct_index between 0 and 2),
  explanation text not null default '',
  source_turn_id uuid references public.dialog_turns(id) on delete set null,
  concept_tag text not null default 'General',
  created_at timestamptz not null default now(),
  unique (batch_id, position)
);

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  batch_id uuid not null references public.exam_batches(id) on delete cascade,
  client_id text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score integer not null default 0 check (score >= 0),
  total integer not null default 0 check (total >= 0),
  created_at timestamptz not null default now(),
  unique (tenant_id, student_id, client_id)
);

create table if not exists public.exam_answers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.exam_questions(id) on delete cascade,
  chosen_index integer not null check (chosen_index between 0 and 2),
  is_correct boolean not null,
  time_ms integer not null default 0 check (time_ms >= 0),
  created_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create table if not exists public.review_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.exam_questions(id) on delete cascade,
  batch_id uuid not null references public.exam_batches(id) on delete cascade,
  reason text not null default 'failed' check (reason in ('failed', 'doubtful', 'manual')),
  next_review_at timestamptz not null default now(),
  box integer not null default 1 check (box between 1 and 5),
  last_result text check (last_result in ('correct', 'incorrect')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, question_id)
);

create table if not exists public.concept_mastery (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  materia text not null default 'General',
  concept_tag text not null,
  attempts integer not null default 0 check (attempts >= 0),
  correct integer not null default 0 check (correct >= 0),
  mastery numeric(4, 3) not null default 0 check (mastery between 0 and 1),
  updated_at timestamptz not null default now(),
  unique (student_id, materia, concept_tag)
);

create table if not exists public.tutor_reports (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  period text not null default '7d',
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists study_sessions_student_idx
  on public.study_sessions(student_id, created_at desc);
create index if not exists study_sessions_tenant_idx
  on public.study_sessions(tenant_id, created_at desc);
create index if not exists exam_batches_student_status_idx
  on public.exam_batches(student_id, status, created_at desc);
create index if not exists dialog_turns_session_idx
  on public.dialog_turns(session_id, position);
create index if not exists dialog_turns_student_idx
  on public.dialog_turns(student_id, created_at desc);
create index if not exists exam_questions_batch_idx
  on public.exam_questions(batch_id, position);
create index if not exists exam_attempts_student_idx
  on public.exam_attempts(student_id, finished_at desc);
create index if not exists exam_answers_attempt_idx
  on public.exam_answers(attempt_id);
create index if not exists review_items_student_due_idx
  on public.review_items(student_id, next_review_at);
create index if not exists concept_mastery_student_idx
  on public.concept_mastery(student_id, materia, mastery);
create index if not exists tutor_reports_student_idx
  on public.tutor_reports(student_id, created_at desc);

-- 4. Permisos y RLS ------------------------------------------------------------

grant select, insert, update, delete on public.study_sessions to authenticated;
grant select, insert, update, delete on public.exam_batches to authenticated;
grant select, insert, update, delete on public.dialog_turns to authenticated;
grant select, insert, update, delete on public.exam_questions to authenticated;
grant select, insert, update, delete on public.exam_attempts to authenticated;
grant select, insert, update, delete on public.exam_answers to authenticated;
grant select, insert, update, delete on public.review_items to authenticated;
grant select, insert, update, delete on public.concept_mastery to authenticated;
grant select, insert, update, delete on public.tutor_reports to authenticated;
grant all on public.study_sessions to service_role;
grant all on public.exam_batches to service_role;
grant all on public.dialog_turns to service_role;
grant all on public.exam_questions to service_role;
grant all on public.exam_attempts to service_role;
grant all on public.exam_answers to service_role;
grant all on public.review_items to service_role;
grant all on public.concept_mastery to service_role;
grant all on public.tutor_reports to service_role;

alter table public.study_sessions enable row level security;
alter table public.exam_batches enable row level security;
alter table public.dialog_turns enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.exam_answers enable row level security;
alter table public.review_items enable row level security;
alter table public.concept_mastery enable row level security;
alter table public.tutor_reports enable row level security;

create or replace function public.can_tutor_tenant(target_tenant uuid)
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
        and m.role in ('tutor', 'admin')
    );
$$;

create or replace function public.can_read_student_tenant(target_tenant uuid, target_student uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target_student = auth.uid() or public.can_tutor_tenant(target_tenant);
$$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'study_sessions' and policyname = 'study_sessions_select'
  ) then
    create policy study_sessions_select on public.study_sessions
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'study_sessions' and policyname = 'study_sessions_insert'
  ) then
    create policy study_sessions_insert on public.study_sessions
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'study_sessions' and policyname = 'study_sessions_update'
  ) then
    create policy study_sessions_update on public.study_sessions
      for update to authenticated
      using (student_id = auth.uid())
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_batches' and policyname = 'exam_batches_select'
  ) then
    create policy exam_batches_select on public.exam_batches
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_batches' and policyname = 'exam_batches_insert'
  ) then
    create policy exam_batches_insert on public.exam_batches
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_batches' and policyname = 'exam_batches_update'
  ) then
    create policy exam_batches_update on public.exam_batches
      for update to authenticated
      using (student_id = auth.uid())
      with check (student_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'dialog_turns' and policyname = 'dialog_turns_select'
  ) then
    create policy dialog_turns_select on public.dialog_turns
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'dialog_turns' and policyname = 'dialog_turns_insert'
  ) then
    create policy dialog_turns_insert on public.dialog_turns
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'dialog_turns' and policyname = 'dialog_turns_update'
  ) then
    create policy dialog_turns_update on public.dialog_turns
      for update to authenticated
      using (student_id = auth.uid())
      with check (student_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_questions' and policyname = 'exam_questions_select'
  ) then
    create policy exam_questions_select on public.exam_questions
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_questions' and policyname = 'exam_questions_insert'
  ) then
    create policy exam_questions_insert on public.exam_questions
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_attempts' and policyname = 'exam_attempts_select'
  ) then
    create policy exam_attempts_select on public.exam_attempts
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_attempts' and policyname = 'exam_attempts_insert'
  ) then
    create policy exam_attempts_insert on public.exam_attempts
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_attempts' and policyname = 'exam_attempts_update'
  ) then
    create policy exam_attempts_update on public.exam_attempts
      for update to authenticated
      using (student_id = auth.uid())
      with check (student_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_answers' and policyname = 'exam_answers_select'
  ) then
    create policy exam_answers_select on public.exam_answers
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exam_answers' and policyname = 'exam_answers_insert'
  ) then
    create policy exam_answers_insert on public.exam_answers
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'review_items' and policyname = 'review_items_select'
  ) then
    create policy review_items_select on public.review_items
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'review_items' and policyname = 'review_items_insert'
  ) then
    create policy review_items_insert on public.review_items
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'review_items' and policyname = 'review_items_update'
  ) then
    create policy review_items_update on public.review_items
      for update to authenticated
      using (student_id = auth.uid())
      with check (student_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'concept_mastery' and policyname = 'concept_mastery_select'
  ) then
    create policy concept_mastery_select on public.concept_mastery
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'concept_mastery' and policyname = 'concept_mastery_insert'
  ) then
    create policy concept_mastery_insert on public.concept_mastery
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'concept_mastery' and policyname = 'concept_mastery_update'
  ) then
    create policy concept_mastery_update on public.concept_mastery
      for update to authenticated
      using (student_id = auth.uid())
      with check (student_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'tutor_reports' and policyname = 'tutor_reports_select'
  ) then
    create policy tutor_reports_select on public.tutor_reports
      for select to authenticated
      using (public.can_read_student_tenant(tenant_id, student_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'tutor_reports' and policyname = 'tutor_reports_insert'
  ) then
    create policy tutor_reports_insert on public.tutor_reports
      for insert to authenticated
      with check (student_id = auth.uid() and public.is_tenant_member(tenant_id));
  end if;
end;
$$;
