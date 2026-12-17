-- Stale-inquiry Telegram reminder: first ping after 12 h (was 4 h), then once a day.
do $$
declare d text := pg_get_functiondef('public.ping_stale_inquiries'::regproc);
begin
  execute replace(d, 'interval ''4 hours''', 'interval ''12 hours''');
end $$;
