-- How the invoice is issued, who it is billed to, and what the price includes (written by the project manager).
alter table public.invoices
  add column if not exists invoice_type text,
  add column if not exists bill_to text,
  add column if not exists includes text;
