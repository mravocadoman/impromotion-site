-- Average client rating per improviser, from the per-actor stars in client_feedback.
-- security_invoker: the view follows client_feedback's RLS, so only admins see it.
create or replace view public.actor_ratings with (security_invoker = on) as
  select (x->>'actor_id')::uuid as actor_id, round(avg((x->>'rating')::numeric), 1) as avg_rating, count(*) as n,
         array_remove(array_agg(x->>'comment' order by f.created_at desc), null) as comments
  from public.client_feedback f, jsonb_array_elements(f.actors) x
  where (x->>'rating') is not null
  group by 1;
revoke all on public.actor_ratings from anon;
grant select on public.actor_ratings to authenticated;
