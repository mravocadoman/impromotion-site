-- Rolled-back check for performer_invoice_apply(): replace KEY with the key from n8n. Ends with ROLLBACK_OK on success.
do $$
declare k text := 'KEY'; b jsonb := '{"source_ref":"t:1","performer":"Testa Persona Viena","number":"TP-1","amount":"150","issued_on":"2026-12-20"}'; r jsonb; c int;
begin
  begin perform performer_invoice_apply('wrong', b); raise exception 'accepted wrong key'; exception when others then if sqlerrm <> 'bad key' then raise; end if; end;
  r := performer_invoice_apply(k, b); if r->>'result' <> 'added' or (r->>'known')::boolean then raise exception 'add %', r; end if;
  r := performer_invoice_apply(k, b); if r->>'result' <> 'seen' then raise exception 'seen %', r; end if;
  r := performer_invoice_apply(k, b || '{"source_ref":"t:2"}'); if r->>'result' <> 'merged' then raise exception 'forwarded twice %', r; end if;
  update invoices set deleted_at = now() where source_ref = 't:1';
  r := performer_invoice_apply(k, b || '{"source_ref":"t:2"}'); if r->>'result' <> 'seen' then raise exception 'deleted came back %', r; end if;
  r := performer_invoice_apply(k, b || '{"source_ref":"t:3","number":"","issued_on":"2026-12-01"}'); if r->>'result' <> 'added' then raise exception 'no number %', r; end if;
  r := performer_invoice_apply(k, b || '{"source_ref":"t:4","number":"","issued_on":"2026-12-08"}'); if r->>'result' <> 'added' then raise exception 'second no number %', r; end if;
  insert into invoices (direction, party, amount_eur) values ('in', 'Testa Persona Viena', 99);
  r := performer_invoice_apply(k, b || '{"source_ref":"t:5","number":"TP-5","amount":"99"}'); if r->>'result' <> 'merged' then raise exception 'typed in by hand %', r; end if;
  r := performer_invoice_apply(k, '{"source_ref":"t:6","performer":"","amount":"5"}'); if r->>'result' <> 'incomplete' then raise exception 'incomplete %', r; end if;
  raise exception 'ROLLBACK_OK';
end $$;
