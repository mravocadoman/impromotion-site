-- Client service contracts made in the CRM: the parsed party details and terms live in `data`.
alter table public.contracts
  add column if not exists inquiry_id uuid references public.inquiries(id) on delete set null,
  add column if not exists number text,
  add column if not exists data jsonb;
