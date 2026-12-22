-- Performer invoices (direction 'in') get their paid date from the bank by themselves.
-- The n8n "SIA Stonks - Bank sync" workflow pulls Swedbank once a day and sends the outgoing
-- payments here. A payment marks an unpaid performer invoice paid when the amount matches and
-- either the invoice number is in the payment reference or the receiver is the performer / party.
-- The key is checked against its sha256, so the key itself lives only in n8n, never in git.

alter table public.invoices add column if not exists paid_bank_ref text;
create unique index if not exists invoices_paid_bank_ref on public.invoices (paid_bank_ref) where paid_bank_ref is not null;

create or replace function public.norm_name(t text)
returns text language sql immutable as $$
  select trim(regexp_replace(translate(lower(coalesce(t, '')), 'āčēģīķļņšūž', 'acegiklnsuz'), '[^a-z0-9]+', ' ', 'g'))
$$;

-- Every word of the name appears in the receiver (any order: banks often show SURNAME NAME).
create or replace function public.name_in(p_name text, p_who text)
returns boolean language sql immutable as $$
  select length(norm_name(p_name)) >= 4 and not exists (
    select 1 from unnest(string_to_array(norm_name(p_name), ' ')) w
     where w <> '' and ' ' || norm_name(p_who) || ' ' not like '% ' || w || ' %')
$$;

create or replace function public.bank_outgoing_apply(p_key text, p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare r jsonb; v_id uuid; v_n int; matched jsonb := '[]'::jsonb;
  amt numeric; d date; who text; ref text; ext text;
begin
  if encode(digest(coalesce(p_key, ''), 'sha256'), 'hex') <> '2b7137c3089ac15463600fb3a5e94cf288c73a19722ea51500777c0eead8ddc7' then
    raise exception 'bad key';
  end if;
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    continue when r->>'direction' is distinct from 'outgoing';
    amt := round((r->>'amount')::numeric, 2); d := (r->>'doc_date')::date;
    who := ' ' || norm_name(r->>'counterparty') || ' '; ref := ' ' || norm_name(r->>'reference') || ' ';
    ext := r->>'external_id';
    continue when ext is null or exists (select 1 from invoices where paid_bank_ref = ext);

    -- Strong: invoice number in the reference. Else: receiver name matches the party or the performer.
    select count(*), min(i.id::text)::uuid into v_n, v_id
      from invoices i left join actors a on a.id = i.actor_id
     where i.direction = 'in' and i.paid_on is null and i.amount_eur = amt
       and (i.issued_on is null or i.issued_on <= d + 3)
       and coalesce(i.number, '') <> '' and length(norm_name(i.number)) >= 3
       and ref like '% ' || norm_name(i.number) || ' %';
    if v_n <> 1 then
      select count(*), min(i.id::text)::uuid into v_n, v_id
        from invoices i left join actors a on a.id = i.actor_id
       where i.direction = 'in' and i.paid_on is null and i.amount_eur = amt
         and (i.issued_on is null or i.issued_on <= d + 3)
         and (name_in(i.party, who) or name_in(a.full_name, who));
    end if;
    if v_n = 1 then
      update invoices set paid_on = d, paid_bank_ref = ext, method = coalesce(method, 'pārskaitījums'),
             notes = trim(coalesce(notes, '') || ' Apmaksa atrasta Swedbank izrakstā.')
       where id = v_id;
      matched := matched || jsonb_build_object('invoice_id', v_id, 'amount', amt, 'paid_on', d);
    end if;
  end loop;
  return jsonb_build_object('matched', matched);
end $$;
revoke all on function public.bank_outgoing_apply(text, jsonb) from public, authenticated;
grant execute on function public.bank_outgoing_apply(text, jsonb) to anon;
