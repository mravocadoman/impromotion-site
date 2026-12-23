-- Performer invoices forwarded by e-mail land in Finanses by themselves (Rihards, 2026-12-23).
-- The n8n workflow "Impromotion: izpildītāju rēķini no e-pasta" reads the PDFs once a day and calls performer_invoice_apply.
-- The key is checked against its sha256, so the key itself lives only in n8n, never in git.
alter table public.invoices add column if not exists source_ref text;
create unique index if not exists invoices_source_ref on public.invoices (source_ref) where source_ref is not null;

create or replace function public.performer_invoice_apply(p_key text, p jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_ref text := nullif(p->>'source_ref', ''); v_party text := left(trim(coalesce(p->>'performer', '')), 200);
  v_num text := nullif(left(trim(coalesce(p->>'number', '')), 80), ''); v_amt numeric := round((p->>'amount')::numeric, 2);
  v_abillio boolean := coalesce((p->>'via_abillio')::boolean, false);
  v_actor uuid; v_booking uuid; v_id uuid; n int; v_known boolean;
begin
  if encode(digest(coalesce(p_key, ''), 'sha256'), 'hex') <> '6d351fe925f5e70403c2badd6eaadb0e359cbaa666462ae32b00e4ff8c5331b5' then raise exception 'bad key'; end if;
  if v_ref is null or v_party = '' or v_amt is null or v_amt <= 0 then return jsonb_build_object('result', 'incomplete'); end if;
  -- Already read, or a second copy of an invoice someone deleted in Finanses.
  if exists (select 1 from invoices where source_ref = v_ref or (direction = 'in' and deleted_at is not null and amount_eur = v_amt
       and norm_name(number) = norm_name(v_num) and issued_on is not distinct from (nullif(p->>'issued_on', ''))::date
       and (name_in(party, v_party) or name_in(v_party, party)))) then return jsonb_build_object('result', 'seen'); end if;

  select count(*), min(id::text)::uuid into n, v_actor from actors where name_in(full_name, v_party) or name_in(v_party, full_name);
  if n <> 1 then v_actor := null; end if;
  v_known := v_actor is not null or exists (select 1 from contracts where kind = 'Sadarbības līgums ar izpildītāju'
               and (name_in(party, v_party) or name_in(v_party, party)));

  -- The same invoice forwarded twice, or already typed in by hand: complete that row instead of adding another.
  select id into v_id from invoices i
   where direction = 'in' and deleted_at is null and amount_eur = v_amt
     and (name_in(i.party, v_party) or name_in(v_party, i.party) or i.actor_id = v_actor)
     and ((v_num is not null and norm_name(i.number) = norm_name(v_num))
          or (i.number is null and v_num is null and i.issued_on = (nullif(p->>'issued_on', ''))::date)
          or (i.source_ref is null and i.paid_on is null and (i.number is null or v_num is null)))
   order by created_at desc limit 1;
  if v_id is not null then
    update invoices set source_ref = coalesce(source_ref, v_ref), number = coalesce(number, v_num), file_url = coalesce(file_url, p->>'file_url'),
           bill_to = coalesce(bill_to, nullif(p->>'pay_to', '')), due_on = coalesce(due_on, (nullif(p->>'due_on', ''))::date) where id = v_id;
    return jsonb_build_object('result', 'merged', 'invoice_id', v_id);
  end if;

  -- The gig it is for, when exactly one played or confirmed gig of this performer has that fee and no invoice yet.
  select count(*), min(b.id::text)::uuid into n, v_booking from bookings b
   where v_actor is not null and b.actor_id = v_actor and b.status in ('confirmed', 'done') and b.actor_fee_eur = v_amt
     and not exists (select 1 from invoices i where i.booking_id = b.id and i.deleted_at is null);
  if n <> 1 then v_booking := null; end if;

  insert into invoices (direction, source_ref, actor_id, booking_id, party, number, amount_eur, method, invoice_type, issued_on, due_on, sent_on, file_url, bill_to, includes, notes)
  values ('in', v_ref, v_actor, v_booking, v_party, v_num, v_amt, case when v_abillio then 'abillio' else 'pārskaitījums' end,
          case when v_abillio then 'Abillio (izpildītājs)' else 'Izpildītāja rēķins (SDV vai SIA)' end,
          (nullif(p->>'issued_on', ''))::date, (nullif(p->>'due_on', ''))::date, (nullif(p->>'received_on', ''))::date, p->>'file_url', nullif(left(p->>'pay_to', 500), ''),
          nullif(left(p->>'description', 500), ''),
          'No e-pasta.' || case when v_known then '' else ' ⚠️ Šāda izpildītāja CRM nav. Pirms maksāšanas pārbaudi, no kā ir rēķins.' end)
  returning id into v_id;
  return jsonb_build_object('result', 'added', 'invoice_id', v_id, 'known', v_known);
end $$;
revoke all on function public.performer_invoice_apply(text, jsonb) from public, authenticated;
grant execute on function public.performer_invoice_apply(text, jsonb) to anon;

-- Unchanged except that deleted (hidden) invoices no longer take a bank payment.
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
     where i.direction = 'in' and i.paid_on is null and i.deleted_at is null and i.amount_eur = amt
       and (i.issued_on is null or i.issued_on <= d + 3)
       and coalesce(i.number, '') <> '' and length(norm_name(i.number)) >= 3
       and ref like '% ' || norm_name(i.number) || ' %';
    if v_n <> 1 then
      select count(*), min(i.id::text)::uuid into v_n, v_id
        from invoices i left join actors a on a.id = i.actor_id
       where i.direction = 'in' and i.paid_on is null and i.deleted_at is null and i.amount_eur = amt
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
