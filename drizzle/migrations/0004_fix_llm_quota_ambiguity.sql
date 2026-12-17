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

  update public.llm_daily_usage as u
     set requests = u.requests + p_requests,
         input_chars = u.input_chars + p_chars,
         updated_at = now()
   where u.user_id = v_user
     and u.usage_date = v_today;

  return query select true, v_requests + p_requests, v_chars + p_chars, v_reset_at;
end;
$$;

revoke all on function public.consume_llm_quota(integer, integer, integer, integer) from public, anon;
grant execute on function public.consume_llm_quota(integer, integer, integer, integer) to authenticated;
revoke all on function public.llm_schema_status() from public, anon;
grant execute on function public.llm_schema_status() to authenticated;