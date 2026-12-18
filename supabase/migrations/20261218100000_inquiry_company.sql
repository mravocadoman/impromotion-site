-- Business inquiries (corporate events, trainings, team building) now ask for the company and city.
alter table public.inquiries add column if not exists company text, add column if not exists city text;

do $$
declare d text := pg_get_functiondef('public.log_inquiry'::regproc);
begin
  d := replace(d, 'shortlist, message, page, source)', 'shortlist, message, page, source, company, city)');
  d := replace(d, 'left(p->>''source'', 80))',
    'left(p->>''source'', 80), nullif(left(trim(p->>''company''), 120), ''''), nullif(left(trim(p->>''city''), 60), ''''))');
  if d not like '%company, city)%' or d not like '%p->>''company''%' then raise exception 'log_inquiry patch did not apply'; end if;
  execute d;
end $$;
