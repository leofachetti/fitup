create table public.avatar_preferences (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  avatar text not null check (avatar in ('masculino','feminino')),
  color text not null check (color in ('preto','azul','verde'))
);
alter table public.avatar_preferences enable row level security;
revoke all on public.avatar_preferences from public, anon, authenticated;
grant select,insert,update,delete on public.avatar_preferences to authenticated;
create policy own_preferences on public.avatar_preferences
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
