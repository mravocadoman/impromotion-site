-- Client feedback after a gig: each inquiry gets a personal link (/atsauksme/?t=…) to a short form that rates
-- the evening, the service and every improviser who played. One answer per inquiry; sending again overwrites it.
alter table public.inquiries
  add column if not exists feedback_token uuid not null unique default gen_random_uuid();

create table if not exists public.client_feedback (
  inquiry_id uuid primary key references public.inquiries(id) on delete cascade,
  created_at timestamptz not null default now(),
  overall smallint not null check (overall between 1 and 5),
  service smallint check (service between 1 and 5),
  actors jsonb not null default '[]',   -- [{actor_id, name, rating 1-5, comment}]
  actors_text text check (char_length(actors_text) <= 2000),  -- when the lineup isn't in the CRM
  liked text check (char_length(liked) <= 2000),
  improve text check (char_length(improve) <= 2000),
  may_quote boolean not null default false,
  quote_name text check (char_length(quote_name) <= 200)
);
alter table public.client_feedback enable row level security;
drop policy if exists client_feedback_admin on public.client_feedback;
create policy client_feedback_admin on public.client_feedback for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public (by token): what the form needs to show, plus the earlier answer if there is one.
create or replace function public.get_feedback_form(p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'event_type', i.event_type, 'event_date', i.event_date, 'name', i.name,
    'actors', coalesce((select jsonb_agg(jsonb_build_object('actor_id', a.id, 'name', a.full_name) order by a.full_name)
                        from public.bookings b join public.actors a on a.id = b.actor_id
                        where b.inquiry_id = i.id and b.status <> 'cancelled'), '[]'),
    'google_review_url', (select google_review_url from public.app_settings limit 1),
    'answer', (select to_jsonb(f) - 'inquiry_id' from public.client_feedback f where f.inquiry_id = i.id))
  from public.inquiries i where i.feedback_token = p_token;
$$;

-- Public (by token): save the answer. Actor ratings are kept only for improvisers who played that gig.
create or replace function public.submit_feedback(p_token uuid, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare iid uuid; acts jsonb;
begin
  select id into iid from public.inquiries where feedback_token = p_token;
  if iid is null then raise exception 'unknown link'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('actor_id', a.id, 'name', a.full_name,
           'rating', case when (x->>'rating') ~ '^[1-5]$' then (x->>'rating')::int end,
           'comment', nullif(left(trim(coalesce(x->>'comment', '')), 1000), ''))), '[]')
    into acts
    from jsonb_array_elements(coalesce(p->'actors', '[]')) x
    join public.actors a on a.id::text = x->>'actor_id'
    where exists (select 1 from public.bookings b where b.inquiry_id = iid and b.actor_id = a.id and b.status <> 'cancelled');
  insert into public.client_feedback (inquiry_id, overall, service, actors, actors_text, liked, improve, may_quote, quote_name)
  values (iid, (p->>'overall')::smallint, nullif(p->>'service', '')::smallint, acts,
          nullif(left(trim(coalesce(p->>'actors_text', '')), 2000), ''),
          nullif(left(trim(coalesce(p->>'liked', '')), 2000), ''), nullif(left(trim(coalesce(p->>'improve', '')), 2000), ''),
          coalesce((p->>'may_quote')::boolean, false), nullif(left(trim(coalesce(p->>'quote_name', '')), 200), ''))
  on conflict (inquiry_id) do update set created_at = now(), overall = excluded.overall, service = excluded.service,
    actors = excluded.actors, actors_text = excluded.actors_text, liked = excluded.liked, improve = excluded.improve, may_quote = excluded.may_quote, quote_name = excluded.quote_name;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.get_feedback_form(uuid) from public;
revoke all on function public.submit_feedback(uuid, jsonb) from public;
grant execute on function public.get_feedback_form(uuid) to anon, authenticated;
grant execute on function public.submit_feedback(uuid, jsonb) to anon, authenticated;
