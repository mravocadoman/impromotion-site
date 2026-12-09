-- Rolled-back check for stonks_apply(): insert, then mark paid, then cancel. Ends with ROLLBACK_OK on success.
do $$
declare r record;
begin
  perform public.stonks_apply('[{"id":"00000000-0000-0000-0000-0000000000a1","number":"INV-TEST-1","status":"sent","party":"Tests SIA","email":"","issued_on":"2026-12-01","due_on":"2026-12-15","total":121,"sent_on":"2026-12-02","paid_on":null}]');
  perform public.stonks_apply('[{"id":"00000000-0000-0000-0000-0000000000a1","number":"INV-TEST-1","status":"paid","party":"Tests SIA","email":"","issued_on":"2026-12-01","due_on":"2026-12-15","total":121,"sent_on":"2026-12-02","paid_on":"2026-12-05"}]');
  select count(*) c, max(paid_on) p, max(sent_on) s into r from invoices where stonks_id='00000000-0000-0000-0000-0000000000a1';
  if r.c <> 1 or r.p <> '2026-12-05' or r.s <> '2026-12-02' then raise exception 'upsert wrong %', r; end if;
  perform public.stonks_apply('[{"id":"00000000-0000-0000-0000-0000000000a1","status":"cancelled"}]');
  if exists (select 1 from invoices where stonks_id='00000000-0000-0000-0000-0000000000a1') then raise exception 'cancel not removed'; end if;
  raise exception 'ROLLBACK_OK';
end $$;
