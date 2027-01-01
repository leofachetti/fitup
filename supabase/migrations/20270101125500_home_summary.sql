-- Read only the signed-in user's current civil day. Keep RLS in effect.
create function public.home_summary(device_zone text)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with profile as (
    select auth.uid() as uid,
      coalesce((select zone from public.diary_profiles where owner_id = auth.uid()), device_zone) as zone
  ), today as (
    select *, (now() at time zone zone)::date as day from profile where uid is not null
  )
  select jsonb_build_object(
    'zone', t.zone, 'day', t.day,
    'consumed', coalesce((select sum((m.nutrients->>'kcal')::numeric)
      from public.meals m where m.owner_id = t.uid and m.day = t.day), 0),
    'goal', coalesce(
      (select d.nutrients->'kcal' from public.daily_targets d
        where d.owner_id = t.uid and d.day = t.day),
      (select g.nutrients->'kcal' from public.goal_versions g
        where g.owner_id = t.uid and g.starts <= t.day
        order by g.starts desc, g.revision desc limit 1)),
    'avatar', a.avatar, 'color', a.color
  ) from today t left join public.avatar_preferences a on a.user_id = t.uid
$$;
revoke all on function public.home_summary(text) from public, anon;
grant execute on function public.home_summary(text) to authenticated;
