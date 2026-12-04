create or replace function public.record_login_activity()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    raise exception 'Sign in to record login activity';
  end if;

  if not exists (
    select 1
    from public.profiles
    where id = current_user_id
      and account_status = 'Active'
  ) then
    raise exception 'An active account is required';
  end if;

  if not exists (
    select 1
    from public.audit_logs
    where actor_user_id = current_user_id
      and action = 'auth.login.success'
      and created_at > now() - interval '5 minutes'
  ) then
    insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
    values (current_user_id, 'auth.login.success', 'auth', current_user_id::text);
  end if;
end;
$$;

revoke all on function public.record_login_activity() from public, anon;
grant execute on function public.record_login_activity() to authenticated;
