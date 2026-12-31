-- No user identifiers or provider credentials in source control.
create table fitup_private.llm_access (
 user_id uuid primary key references auth.users on delete cascade
);
create table fitup_private.llm_limits (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 per_minute int not null default 5 check(per_minute>=0),
 per_day int not null default 50 check(per_day>=0),
 global_day int not null default 200 check(global_day>=0),
 daily_usd numeric not null default 0.10 check(daily_usd>=0)
);
insert into fitup_private.llm_limits default values;
create table fitup_private.llm_usage (
 id uuid primary key default gen_random_uuid(),
 user_id uuid references auth.users on delete set null,
 created_at timestamptz not null default clock_timestamp(),
 provider text not null default 'openai',
 model text not null default 'gpt-4.1-mini-2025-04-14',
 input_tokens int check(input_tokens>=0),
 output_tokens int check(output_tokens>=0),
 latency_ms int check(latency_ms>=0),
 status text not null default 'pending' check(status in ('pending','ok','unclear','invalid','error')),
 estimated_cost numeric not null default 0.002
);
create index llm_time on fitup_private.llm_usage(created_at);
revoke all on fitup_private.llm_usage,fitup_private.llm_access,fitup_private.llm_limits from public,anon,authenticated;

create function public.reserve_interpretation(actor uuid) returns text
language plpgsql security definer set search_path='' as $$
declare
 cfg fitup_private.llm_limits%rowtype;
 t timestamptz;
 midnight timestamptz;
 ticket uuid;
begin
 if not exists(select 1 from fitup_private.llm_access where user_id=actor) then return 'denied'; end if;
 select * into cfg from fitup_private.llm_limits where singleton for update;
 if not found or not cfg.enabled then return 'disabled'; end if;
 t:=clock_timestamp();
 midnight:=date_trunc('day',t,'America/Sao_Paulo');
 if (select count(*) from fitup_private.llm_usage where user_id=actor and created_at>t-interval '1 minute')>=cfg.per_minute
 or (select count(*) from fitup_private.llm_usage where user_id=actor and created_at>=midnight)>=cfg.per_day
 or (select count(*) from fitup_private.llm_usage where created_at>=midnight)>=cfg.global_day
 or (select coalesce(sum(estimated_cost),0) from fitup_private.llm_usage where created_at>=midnight)+0.002>cfg.daily_usd
 then return 'limit'; end if;
 insert into fitup_private.llm_usage(user_id) values(actor) returning id into ticket;
 return ticket::text;
end $$;
create function public.finish_interpretation(ticket uuid,outcome text,elapsed int,tin int,tout int) returns void
language sql security definer set search_path='' as $$
 update fitup_private.llm_usage set status=outcome,latency_ms=elapsed,input_tokens=tin,output_tokens=tout,
 estimated_cost=coalesce((tin*0.40+tout*1.60)/1000000,estimated_cost)
 where id=ticket and status='pending'
$$;
revoke all on function public.reserve_interpretation(uuid), public.finish_interpretation(uuid,text,int,int,int) from public,anon,authenticated;
grant execute on function public.reserve_interpretation(uuid), public.finish_interpretation(uuid,text,int,int,int) to service_role;
