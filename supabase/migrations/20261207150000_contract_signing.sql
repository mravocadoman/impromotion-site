-- E-signing for contracts made in the CRM (simple electronic signature, DocuSign-style):
-- the admin freezes the contract text and sends each signer a personal link; a signer opens it,
-- types their name and signs; when everyone has signed, the contract is marked signed and all get a copy.
alter table public.contracts
  add column if not exists body_html text,
  add column if not exists body_sha256 text,
  add column if not exists locked_at timestamptz;

create table if not exists public.contract_signers (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  role text not null check (role in ('impromotion', 'party')),
  name text not null,
  email text not null,
  token uuid not null unique default gen_random_uuid(),
  sent_at timestamptz,
  viewed_at timestamptz,
  signed_at timestamptz,
  signed_name text,
  signed_ip text,
  signed_ua text
);
alter table public.contract_signers enable row level security;
drop policy if exists contract_signers_admin on public.contract_signers;
create policy contract_signers_admin on public.contract_signers for all using (public.is_admin()) with check (public.is_admin());

create or replace function public._contract_mail(ev text, s public.contract_signers, c public.contracts)
returns void language sql security definer set search_path = public, extensions as $$
  select net.http_post(
    url := 'https://marketingaskola.app.n8n.cloud/webhook/impromotion-contract?k=imp-actor-2026',
    body := jsonb_build_object('event', ev, 'email', s.email, 'full_name', s.name, 'number', c.number,
      'party', c.party, 'kind', c.kind, 'link', 'https://impromotion.lv/ligums/?t=' || s.token),
    headers := '{"Content-Type": "application/json"}'::jsonb);
$$;

-- Admin: freeze the text and e-mail every signer a link. Re-sending replaces unsigned signers.
create or replace function public.send_contract_for_signing(p_contract uuid, p_html text, p_signers jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare c public.contracts; s public.contract_signers; x jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if coalesce(length(p_html), 0) < 200 then raise exception 'empty contract'; end if;
  select * into c from public.contracts where id = p_contract for update;
  if c.id is null then raise exception 'no contract'; end if;
  if exists (select 1 from public.contract_signers where contract_id = c.id and signed_at is not null) then
    raise exception 'already signed by someone; make a new contract to change it';
  end if;
  delete from public.contract_signers where contract_id = c.id;
  update public.contracts set body_html = p_html, body_sha256 = encode(digest(p_html, 'sha256'), 'hex'),
    locked_at = now(), sent_on = current_date where id = c.id returning * into c;
  for x in select * from jsonb_array_elements(p_signers) loop
    insert into public.contract_signers (contract_id, role, name, email, sent_at)
    values (c.id, x->>'role', left(x->>'name', 120), lower(trim(x->>'email')), now()) returning * into s;
    perform public._contract_mail('contract_invite', s, c);
  end loop;
  return jsonb_build_object('ok', true, 'sha256', c.body_sha256);
end $$;

-- Public (by token): read the frozen contract and who has signed.
create or replace function public.get_signing(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare s public.contract_signers; c public.contracts;
begin
  select * into s from public.contract_signers where token = p_token;
  if s.id is null then return null; end if;
  update public.contract_signers set viewed_at = coalesce(viewed_at, now()) where id = s.id;
  select * into c from public.contracts where id = s.contract_id;
  return jsonb_build_object('number', c.number, 'kind', c.kind, 'party', c.party, 'html', c.body_html, 'sha256', c.body_sha256,
    'me', jsonb_build_object('name', s.name, 'role', s.role, 'signed_at', s.signed_at, 'signed_name', s.signed_name),
    'signers', (select jsonb_agg(jsonb_build_object('name', name, 'role', role, 'signed_at', signed_at, 'signed_name', signed_name) order by role)
                from public.contract_signers where contract_id = c.id));
end $$;

-- Public (by token): sign. When the last signer signs, the contract is marked signed and everyone gets the link again.
create or replace function public.sign_contract(p_token uuid, p_name text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare s public.contract_signers; c public.contracts; h json; o public.contract_signers;
begin
  if length(trim(coalesce(p_name, ''))) < 3 then raise exception 'name required'; end if;
  select * into s from public.contract_signers where token = p_token for update;
  if s.id is null then raise exception 'unknown link'; end if;
  if s.signed_at is not null then return jsonb_build_object('ok', true, 'already', true); end if;
  h := nullif(current_setting('request.headers', true), '')::json;
  update public.contract_signers set signed_at = now(), signed_name = left(trim(p_name), 120),
    signed_ip = left(coalesce(h->>'x-forwarded-for', h->>'x-real-ip', ''), 100), signed_ua = left(coalesce(h->>'user-agent', ''), 300)
  where id = s.id;
  if not exists (select 1 from public.contract_signers where contract_id = s.contract_id and signed_at is null) then
    update public.contracts set signed_on = current_date where id = s.contract_id returning * into c;
    for o in select * from public.contract_signers where contract_id = c.id loop
      perform public._contract_mail('contract_done', o, c);
    end loop;
  end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._contract_mail(text, public.contract_signers, public.contracts) from public, anon, authenticated;
revoke all on function public.send_contract_for_signing(uuid, text, jsonb) from public, anon;
grant execute on function public.send_contract_for_signing(uuid, text, jsonb) to authenticated;
grant execute on function public.get_signing(uuid) to anon, authenticated;
grant execute on function public.sign_contract(uuid, text) to anon, authenticated;
