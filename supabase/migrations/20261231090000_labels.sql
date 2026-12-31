create table public.label_versions (
 owner_id uuid references public.diary_profiles on delete cascade,
 id uuid not null,
 revision bigint generated always as identity,
 name text not null check(length(trim(name)) between 1 and 60),
 amount numeric not null check(amount between 0.01 and 99999),
 unit text not null check(unit in ('g','ml')),
 kcal numeric not null check(kcal between 0 and 99999),
 proteina numeric not null check(proteina between 0 and 99999),
 carbo numeric not null check(carbo between 0 and 99999),
 gordura numeric not null check(gordura between 0 and 99999),
 primary key(owner_id,id)
);
alter table public.label_versions enable row level security;
revoke all on public.label_versions from public,anon,authenticated;
grant select,insert(owner_id,id,name,amount,unit,kcal,proteina,carbo,gordura)
 on public.label_versions to authenticated;
create policy read_own_labels on public.label_versions for select to authenticated using(owner_id=(select auth.uid()));
create policy insert_own_labels on public.label_versions for insert to authenticated with check(owner_id=(select auth.uid()));
