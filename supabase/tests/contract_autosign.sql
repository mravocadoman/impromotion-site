-- Run after (or together with) 20261223230000_contract_autosign.sql. Ends in ROLLBACK_OK: nothing is kept and no e-mail leaves.
do $$
declare a uuid; k uuid; q int; body text := repeat('x', 300);
  two jsonb := '[{"role":"impromotion","name":"Rihards Zeiļa","email":"t1@example.com"},{"role":"party","name":"Tests Tests","email":"t2@example.com"}]';
begin
  select id into a from public.profiles where role = 'admin' limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated', 'email', 't@example.com')::text, true);
  assert public.is_admin(), 'not admin';

  -- performer: Impromotion signed at once, only the performer is mailed, the contract is not finished yet
  insert into public.contracts (kind, party, number) values ('Sadarbības līgums ar izpildītāju', 'Tests', 'T-1') returning id into k;
  select count(*) into q from net.http_request_queue;
  perform public.send_contract_for_signing(k, body, two);
  assert (select signed_at is not null and auto_signed and signed_name = 'Rihards Zeiļa' from public.contract_signers where contract_id = k and role = 'impromotion'), 'not auto-signed';
  assert (select signed_at is null from public.contract_signers where contract_id = k and role = 'party'), 'party signed';
  assert (select count(*) from net.http_request_queue) = q + 1, 'one invite expected';
  assert (select signed_on is null from public.contracts where id = k), 'finished too early';
  -- can be corrected and re-sent until the performer signs, then not
  perform public.send_contract_for_signing(k, body, two);
  perform public.sign_contract((select token from public.contract_signers where contract_id = k and role = 'party'), 'Tests Tests');
  assert (select signed_on is not null from public.contracts where id = k), 'not finished';
  begin
    perform public.send_contract_for_signing(k, body, two);
    raise exception 'resend allowed';
  exception when others then
    assert sqlerrm like 'already signed%', sqlerrm;
  end;

  -- client contract: still waits for both
  insert into public.contracts (kind, party, number) values ('Pakalpojuma līgums ar klientu', 'Tests', 'T-2') returning id into k;
  perform public.send_contract_for_signing(k, body, two);
  assert (select count(*) from public.contract_signers where contract_id = k and signed_at is null) = 2, 'client auto-signed';
  raise exception 'ROLLBACK_OK';
end $$;
