create index if not exists customer_reports_customer_id
  on public.customer_reports (customer_id);
create index if not exists customer_reports_job_id
  on public.customer_reports (job_id);
create index if not exists customer_reports_wireman_id
  on public.customer_reports (wireman_id);
create index if not exists wireman_inquiries_wireman_id
  on public.wireman_inquiries (wireman_id);
create index if not exists inquiry_messages_sender_user_id
  on public.wireman_inquiry_messages (sender_user_id);
