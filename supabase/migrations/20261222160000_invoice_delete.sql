-- Finanses: deleting an invoice synced from stonksms only hides it (deleted_at), so stonks_apply,
-- which finds rows by stonks_id, updates the hidden row instead of inserting it again.
-- A paid date set by hand in the CRM is kept when stonksms still says unpaid.
alter table public.invoices add column if not exists deleted_at timestamptz;

create or replace function public.stonks_apply(p_rows jsonb)
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare r jsonb; n int := 0; v_id uuid; v_inq uuid;
begin
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    if r->>'status' = 'cancelled' then
      delete from invoices where stonks_id = (r->>'id')::uuid;
      continue;
    end if;
    v_id := null; v_inq := null;
    select id into v_id from invoices where stonks_id = (r->>'id')::uuid;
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
      -- a hidden (deleted_at) row is updated, never inserted again; a paid date set in the CRM stays
      update invoices set
        stonks_id = (r->>'id')::uuid, stonks_status = r->>'status',
        number = coalesce(r->>'number', number), amount_eur = (r->>'total')::numeric,
        issued_on = (r->>'issued_on')::date, due_on = (r->>'due_on')::date,
        sent_on = coalesce((r->>'sent_on')::date, sent_on),
        paid_on = coalesce((r->>'paid_on')::date, paid_on)
      where id = v_id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $function$;
