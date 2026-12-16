-- Fase A: SQL aditivo de la pasarela LLM.
-- NO EJECUTAR sin confirmación explícita de Alberto.
-- Añade tablas y políticas propias; no modifica tablas, políticas ni datos existentes.

create table if not exists public.llm_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default ((timezone('utc', now()))::date),
  requests integer not null default 0 check (requests >= 0),
  input_chars integer not null default 0 check (input_chars >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

comment on table public.llm_daily_usage is
  'Contador diario de peticiones y caracteres enviados a la pasarela LLM. No guarda texto del usuario.';

alter table public.llm_daily_usage enable row level security;

drop policy if exists "llm_daily_usage_select_own" on public.llm_daily_usage;
create policy "llm_daily_usage_select_own"
  on public.llm_daily_usage
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "llm_daily_usage_delete_own" on public.llm_daily_usage;
create policy "llm_daily_usage_delete_own"
  on public.llm_daily_usage
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, delete on public.llm_daily_usage to authenticated;

create or replace function public.consume_llm_quota(
  p_requests integer,
  p_chars integer,
  p_max_requests integer default 30,
  p_max_chars integer default 120000
)
returns table (
  allowed boolean,
  requests integer,
  input_chars integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_today date := (timezone('utc', now()))::date;
  v_requests integer := 0;
  v_chars integer := 0;
  v_reset_at timestamptz;
begin
  if v_user is null then
    raise exception 'not authenticated';
  end if;
  if p_requests is null or p_requests < 1 or p_chars is null or p_chars < 0 then
    raise exception 'invalid quota request';
  end if;
  if p_max_requests is null or p_max_requests < 1 or p_max_chars is null or p_max_chars < 0 then
    raise exception 'invalid quota limits';
  end if;

  v_reset_at := ((v_today + 1)::timestamp at time zone 'UTC');

  insert into public.llm_daily_usage (user_id, usage_date)
  values (v_user, v_today)
  on conflict (user_id, usage_date) do nothing;

  select u.requests, u.input_chars
    into v_requests, v_chars
    from public.llm_daily_usage u
   where u.user_id = v_user
     and u.usage_date = v_today
   for update;

  if v_requests + p_requests > p_max_requests
     or v_chars + p_chars > p_max_chars then
    return query select false, v_requests, v_chars, v_reset_at;
    return;
  end if;

  update public.llm_daily_usage
     set requests = requests + p_requests,
         input_chars = input_chars + p_chars,
         updated_at = now()
   where user_id = v_user
     and usage_date = v_today;

  return query select true, v_requests + p_requests, v_chars + p_chars, v_reset_at;
end;
$$;

revoke all on function public.consume_llm_quota(integer, integer, integer, integer) from public;
grant execute on function public.consume_llm_quota(integer, integer, integer, integer) to authenticated;

create table if not exists public.llm_document_consent (
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id text not null check (char_length(document_id) between 1 and 128),
  consent_version text not null check (char_length(consent_version) between 1 and 64),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, document_id)
);

comment on table public.llm_document_consent is
  'Consentimiento revocable por documento para enviar texto a la IA semántica. No guarda el texto del documento.';

alter table public.llm_document_consent enable row level security;

drop policy if exists "llm_document_consent_select_own" on public.llm_document_consent;
create policy "llm_document_consent_select_own"
  on public.llm_document_consent
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "llm_document_consent_insert_own" on public.llm_document_consent;
create policy "llm_document_consent_insert_own"
  on public.llm_document_consent
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "llm_document_consent_update_own" on public.llm_document_consent;
create policy "llm_document_consent_update_own"
  on public.llm_document_consent
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "llm_document_consent_delete_own" on public.llm_document_consent;
create policy "llm_document_consent_delete_own"
  on public.llm_document_consent
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.llm_document_consent to authenticated;
