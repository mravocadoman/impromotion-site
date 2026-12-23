-- Performer contracts are signed for Impromotion the moment they are sent (Rihards, 2026-12-23), so only the performer has to sign.
-- Client contracts still wait for his own signature. The row says it was automatic and which admin sent it.
alter table public.contract_signers add column if not exists auto_signed boolean not null default false;

-- Admin: freeze the text and e-mail every signer a link. Re-sending replaces the signers until a person has signed.
create or replace function public.send_contract_for_signing(p_contract uuid, p_html text, p_signers jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare c public.contracts; s public.contract_signers; x jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if coalesce(length(p_html), 0) < 200 then raise exception 'empty contract'; end if;
  select * into c from public.contracts where id = p_contract for update;
  if c.id is null then raise exception 'no contract'; end if;
  if exists (select 1 from public.contract_signers where contract_id = c.id and signed_at is not null and not auto_signed) then
    raise exception 'already signed by someone; make a new contract to change it';
  end if;
  delete from public.contract_signers where contract_id = c.id;
  update public.contracts set body_html = p_html, body_sha256 = encode(digest(p_html, 'sha256'), 'hex'),
    locked_at = now(), sent_on = current_date where id = c.id returning * into c;
  for x in select * from jsonb_array_elements(p_signers) loop
    insert into public.contract_signers (contract_id, role, name, email, sent_at)
    values (c.id, x->>'role', left(x->>'name', 120), lower(trim(x->>'email')), now()) returning * into s;
    if s.role = 'impromotion' and s.name = 'Rihards Zeiļa' and c.kind = 'Sadarbības līgums ar izpildītāju' then
      update public.contract_signers set signed_at = now(), signed_name = s.name, auto_signed = true,
        signed_ua = 'auto: standing authorisation of Rihards Zeiļa (2026-12-23), sent by ' || coalesce(auth.jwt()->>'email', auth.uid()::text, '?')
      where id = s.id;
    else
      perform public._contract_mail('contract_invite', s, c);
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'sha256', c.body_sha256);
end $$;
