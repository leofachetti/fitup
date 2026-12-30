create schema fitup_private;
revoke all on schema fitup_private from public, anon, authenticated;

create table public.diary_profiles (
  owner_id uuid primary key default auth.uid() references auth.users on delete cascade,
  zone text not null check (length(zone) between 1 and 80 and (now() at time zone zone) is not null)
);
create table public.goal_versions (
  owner_id uuid default auth.uid() references public.diary_profiles on delete cascade,
  id uuid not null,
  revision bigint generated always as identity,
  starts date not null check (isfinite(starts)),
  nutrients jsonb not null,
  plan jsonb not null check (
    (jsonb_typeof(plan->'profile')='string' and plan->>'unit' in ('g','%')
    and jsonb_array_length(plan->'amounts')=3
    and jsonb_typeof(plan->'amounts'->0)='number'
    and jsonb_typeof(plan->'amounts'->1)='number'
    and jsonb_typeof(plan->'amounts'->2)='number') is true
  ),
  primary key(owner_id,id)
);
create index goal_calendar on public.goal_versions(owner_id,starts desc,revision desc);
create table public.daily_targets (
  owner_id uuid not null,
  day date not null,
  version_id uuid not null,
  nutrients jsonb not null,
  primary key(owner_id,day),
  foreign key(owner_id,version_id) references public.goal_versions(owner_id,id) on delete cascade
);
create index target_version on public.daily_targets(owner_id,version_id);
create table public.meals (
  owner_id uuid default auth.uid() references public.diary_profiles on delete cascade,
  id uuid not null,
  day date not null check (isfinite(day)),
  eaten_at time not null,
  name text not null check (length(trim(name)) between 1 and 80),
  nutrients jsonb not null,
  primary key(owner_id,id)
);
create index meal_calendar on public.meals(owner_id,day,eaten_at);
do $$
declare t text;
begin
  foreach t in array array['diary_profiles','goal_versions','daily_targets','meals'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy own_read on public.%I for select to authenticated using(owner_id=(select auth.uid()))',t);
    if t in ('goal_versions','meals') then
      execute format($check$alter table public.%I add constraint valid_nutrients check (
        jsonb_typeof(nutrients)='object' and nutrients ?& array['kcal','proteina','carbo','gordura']
        and nutrients->'kcal' between '0'::jsonb and '99999'::jsonb
        and nutrients->'proteina' between '0'::jsonb and '99999'::jsonb
        and nutrients->'carbo' between '0'::jsonb and '99999'::jsonb
        and nutrients->'gordura' between '0'::jsonb and '99999'::jsonb)$check$,t);
    end if;
  end loop;
end $$;
grant insert(owner_id,zone) on public.diary_profiles to authenticated;
grant insert(owner_id,id,starts,nutrients,plan) on public.goal_versions to authenticated;
grant insert(owner_id,id,day,eaten_at,name,nutrients),update(eaten_at,name,nutrients),delete on public.meals to authenticated;
create policy new_profile on public.diary_profiles for insert to authenticated with check(owner_id=(select auth.uid()));
create policy new_goal on public.goal_versions for insert to authenticated with check(
  owner_id=(select auth.uid()) and starts >= (select (clock_timestamp() at time zone zone)::date from public.diary_profiles)
);
create policy new_meal on public.meals for insert to authenticated with check(
  owner_id=(select auth.uid()) and day <= (select (now() at time zone zone)::date from public.diary_profiles)
);
create policy change_meal on public.meals for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy remove_meal on public.meals for delete to authenticated using(owner_id=(select auth.uid()));

-- Rebuild missing closed days from immutable versions, including days without meals.
create function fitup_private.close_days() returns void language sql set search_path='' as $$
  insert into public.daily_targets(owner_id,day,version_id,nutrients)
  select p.owner_id,first_day+n,g.id,g.nutrients
  from public.diary_profiles p
  cross join lateral (select min(starts) first_day from public.goal_versions where owner_id=p.owner_id) f
  cross join lateral generate_series(0,(now() at time zone p.zone)::date-first_day-1) n
  cross join lateral (
    select id,nutrients from public.goal_versions
    where owner_id=p.owner_id and starts<=first_day+n order by starts desc,revision desc limit 1
  ) g
  where not exists(select from public.daily_targets d where d.owner_id=p.owner_id and d.day=first_day+n)
  on conflict do nothing;
$$;
revoke all on function fitup_private.close_days() from public,anon,authenticated;
