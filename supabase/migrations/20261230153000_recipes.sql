create table public.recipe_versions (
 owner_id uuid references public.diary_profiles on delete cascade,
 id uuid not null,
 revision bigint generated always as identity,
 name text not null check(length(trim(name)) between 1 and 60),
 portions numeric not null check(portions between 0.01 and 9999),
 parts jsonb not null check(jsonb_typeof(parts)='array' and jsonb_array_length(parts) between 1 and 60),
 primary key(owner_id,id)
);
alter table public.recipe_versions enable row level security;
revoke all on public.recipe_versions from public,anon,authenticated;
grant select,insert(owner_id,id,name,portions,parts) on public.recipe_versions to authenticated;
create policy own_recipes on public.recipe_versions for select to authenticated using(owner_id=(select auth.uid()));
create policy new_recipe on public.recipe_versions for insert to authenticated with check(owner_id=(select auth.uid()));
alter table public.meals add column parts jsonb check(jsonb_typeof(parts)='array' and jsonb_array_length(parts) between 1 and 60);
grant insert(parts),update(parts) on public.meals to authenticated;
