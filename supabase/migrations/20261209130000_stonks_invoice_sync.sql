-- Client invoices issued in stonksms (SIA "Stonks" invoicing app) show up in Finanses by themselves:
-- every 10 minutes pg_cron calls stonks_pull(), which reads the previous run's response from pg_net,
-- upserts the invoices (number, amount, sent and paid dates), then asks stonksms for a fresh list.
-- The stonksms secret lives in Vault as 'stonks_ingest_secret' (set by hand, never in git).

alter table public.invoices
  add column if not exists stonks_id uuid unique,
  add column if not exists stonks_status text;

create table if not exists public.stonks_sync (
  id int primary key default 1 check (id = 1),
  request_id bigint,
  requested_at timestamptz,
  synced_at timestamptz,
  last_error text,
  last_count int
);
alter table public.stonks_sync enable row level security;
drop policy if exists "admins read stonks_sync" on public.stonks_sync;
create policy "admins read stonks_sync" on public.stonks_sync for select to authenticated using (public.is_admin());
insert into public.stonks_sync (id) values (1) on conflict do nothing;

-- Upsert one list of invoices from the stonksms feed. Kept separate from the HTTP part so it can be tested.
create or replace function public.stonks_apply(p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare r jsonb; n int := 0; v_id uuid; v_inq uuid;
begin
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    -- Cancelled in stonksms: drop the mirrored row.
    if r->>'status' = 'cancelled' then
      delete from invoices where stonks_id = (r->>'id')::uuid;
      continue;
    end if;
    v_id := null; v_inq := null;
    select id into v_id from invoices where stonks_id = (r->>'id')::uuid;
    -- A row Kloja typed in by hand with the same number is adopted, not duplicated.
    if v_id is null and coalesce(r->>'number', '') <> '' then
      select id into v_id from invoices
       where stonks_id is null and direction = 'out' and number = r->>'number' limit 1;
    end if;
    if v_id is null then
      select id into v_inq from inquiries
       where coalesce(r->>'email', '') <> '' and lower(email) = lower(r->>'email')
       order by event_date desc nulls last limit 1;
      insert into invoices (direction, stonks_id, stonks_status, inquiry_id, party, number, amount_eur, method,
                            invoice_type, issued_on, due_on, sent_on, paid_on, notes)
      values ('out', (r->>'id')::uuid, r->>'status', v_inq, coalesce(r->>'party', 'Klients'), r->>'number',
              (r->>'total')::numeric, 'pārskaitījums', 'SIA “Stonks” rēķins ar PVN',
              (r->>'issued_on')::date, (r->>'due_on')::date, (r->>'sent_on')::date, (r->>'paid_on')::date,
              'No stonksms');
    else
      update invoices set
        stonks_id = (r->>'id')::uuid, stonks_status = r->>'status',
        number = coalesce(r->>'number', number), amount_eur = (r->>'total')::numeric,
        issued_on = (r->>'issued_on')::date, due_on = (r->>'due_on')::date,
        sent_on = coalesce((r->>'sent_on')::date, sent_on),
        paid_on = (r->>'paid_on')::date
      where id = v_id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.stonks_apply(jsonb) from public, anon, authenticated;

create or replace function public.stonks_pull()
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s stonks_sync; resp record; secret text; n int;
begin
  select * into s from stonks_sync where id = 1;
  if s.request_id is not null then
    select status_code, content, error_msg into resp from net._http_response where id = s.request_id;
    if found then
      if resp.status_code = 200 then
        n := stonks_apply((resp.content::jsonb)->'invoices');
        update stonks_sync set synced_at = now(), last_count = n, last_error = null where id = 1;
      else
        update stonks_sync set last_error = coalesce(resp.status_code::text, '') || ' ' || coalesce(left(resp.error_msg, 200), left(resp.content, 200), '') where id = 1;
      end if;
    end if;
  end if;
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'stonks_ingest_secret';
  if secret is null then
    update stonks_sync set last_error = 'Vault secret stonks_ingest_secret missing' where id = 1;
    return;
  end if;
  update stonks_sync set requested_at = now(), request_id = net.http_get(
    url := 'https://stonksms.lovable.app/api/public/impromotion-invoices',
    headers := jsonb_build_object('x-ingest-secret', secret),
    timeout_milliseconds := 20000)
  where id = 1;
end $$;
revoke all on function public.stonks_pull() from public, anon, authenticated;

select cron.unschedule('stonks-invoice-sync') where exists (select 1 from cron.job where jobname = 'stonks-invoice-sync');
select cron.schedule('stonks-invoice-sync', '*/10 * * * *', 'select public.stonks_pull()');
