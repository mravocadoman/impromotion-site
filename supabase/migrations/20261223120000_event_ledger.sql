-- Event ledger in Finanses (replaces the spreadsheet): who performed and for how much, and cash that has no invoice.
-- crew: [{"n": name, "fee": eur, "cash": bool, "paid_on": date|null, "inv": invoice id|null}]. Free names, because not every
-- performer has a CRM profile; bookings are not used here since confirming one e-mails the actor.
alter table public.inquiries
  add column if not exists crew jsonb not null default '[]'::jsonb check (jsonb_typeof(crew) = 'array'),
  add column if not exists client_cash boolean not null default false,
  add column if not exists client_paid_on date;
