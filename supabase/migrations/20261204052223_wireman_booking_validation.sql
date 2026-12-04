create or replace function public.book_job(
  p_wireman_id uuid,
  p_issue varchar,
  p_location varchar,
  p_priority varchar,
  p_scheduled_for timestamptz,
  p_description text
)
returns varchar
language plpgsql
security definer
set search_path = ''
as $$
declare
  generated_id varchar(24);
  customer_phone varchar(25);
begin
  if not public.is_active_user() or public.current_app_role() <> 'customer' then
    raise exception 'Only active customers can book a wireman';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = p_wireman_id and role = 'wireman' and account_status = 'Active'
  ) then
    raise exception 'Select an active wireman';
  end if;
  if nullif(trim(coalesce(p_issue, '')), '') is null or length(trim(coalesce(p_issue, ''))) > 120
     or nullif(trim(coalesce(p_location, '')), '') is null or length(trim(coalesce(p_location, ''))) > 180
     or length(coalesce(p_description, '')) > 2000
     or coalesce(p_priority, '') not in ('Routine', 'High', 'Urgent') then
    raise exception 'Provide a valid service, location, priority, and work description';
  end if;
  if p_scheduled_for is null or p_scheduled_for <= now() then
    raise exception 'Choose a future booking time';
  end if;

  select phone into customer_phone from public.profiles where id = (select auth.uid());
  generated_id := 'JOB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.jobs (
    job_id, customer_id, wireman_id, issue, location, priority, scheduled_for, description
  ) values (
    generated_id, (select auth.uid()), p_wireman_id, trim(p_issue), trim(p_location),
    p_priority, p_scheduled_for, trim(coalesce(p_description, ''))
  );
  insert into public.wireman_inquiries (
    customer_id, wireman_id, topic, message, callback_phone, status
  ) values (
    (select auth.uid()), p_wireman_id, 'Other',
    'Booking chat for job ' || generated_id || ': ' || trim(p_issue),
    coalesce(customer_phone, ''), 'Accepted'
  );
  return generated_id;
end;
$$;

drop policy if exists "Customers can create their own inquiries"
  on public.wireman_inquiries;

create policy "Customers can create their own inquiries"
  on public.wireman_inquiries for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and (select public.current_app_role()) = 'customer'
    and (select public.is_active_user())
    and wireman_id is null
    and status = 'Open'
  );
