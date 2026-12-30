create table public.assessments (
 owner_id uuid references public.diary_profiles on delete cascade,
 id uuid not null,
 day date not null check(isfinite(day)),
 note text not null default '' check(length(note)<=600),
 weight numeric(6,2) check(weight>0),
 waist numeric(6,2) check(waist>0),
 abdomen numeric(6,2) check(abdomen>0),
 hip numeric(6,2) check(hip>0),
 arm_r numeric(6,2) check(arm_r>0),
 arm_l numeric(6,2) check(arm_l>0),
 thigh_r numeric(6,2) check(thigh_r>0),
 thigh_l numeric(6,2) check(thigh_l>0),
 check(num_nonnulls(weight,waist,abdomen,hip,arm_r,arm_l,thigh_r,thigh_l)>0),
 primary key(owner_id,id), unique(owner_id,day)
);
alter table public.assessments enable row level security;
revoke all on public.assessments from public,anon,authenticated;
grant select,insert,delete,update(day,note,weight,waist,abdomen,hip,arm_r,arm_l,thigh_r,thigh_l) on public.assessments to authenticated;
create policy assessments_owner on public.assessments for all to authenticated
using(owner_id=(select auth.uid()))
with check(owner_id=(select auth.uid()) and day<=(select (now() at time zone zone)::date from public.diary_profiles));
alter table public.avatar_preferences add column criteria jsonb not null default '{}' check(jsonb_typeof(criteria)='object');
