-- Finance page (admin only): invoices both ways and signed performer contracts.
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  direction text not null check (direction in ('out', 'in')),          -- out: we bill a client; in: a performer bills us
  inquiry_id uuid references public.inquiries(id) on delete set null,
  booking_id uuid references public.bookings(id) on delete set null,
  actor_id uuid references public.actors(id) on delete set null,
  party text not null,                                                  -- client or performer name as on the invoice
  number text,
  amount_eur numeric(10,2) not null check (amount_eur >= 0),            -- total to pay, VAT included when there is VAT
  method text check (method in ('pārskaitījums', 'abillio', 'skaidrā naudā')),
  issued_on date,
  due_on date,
  sent_on date,
  paid_on date,
  file_url text,
  notes text
);
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_id uuid references public.actors(id) on delete set null,
  party text not null,
  kind text not null default 'Sadarbības līgums ar izpildītāju',
  sent_on date,
  signed_on date,
  ends_on date,
  file_url text,
  notes text
);
alter table public.invoices enable row level security;
alter table public.contracts enable row level security;
create policy invoices_admin on public.invoices for all using (public.is_admin()) with check (public.is_admin());
create policy contracts_admin on public.contracts for all using (public.is_admin()) with check (public.is_admin());
create index invoices_inquiry on public.invoices (inquiry_id);
create index invoices_booking on public.invoices (booking_id);
