alter table public.avatar_preferences
 add column favorite_id uuid,
 add column restart_id uuid,
 add constraint favorite_owned foreign key(user_id,favorite_id)
 references public.assessments(owner_id,id) on delete set null (favorite_id),
 add constraint restart_owned foreign key(user_id,restart_id)
 references public.assessments(owner_id,id) on delete set null (restart_id);
