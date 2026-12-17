create table stride_private.replies (
 coach uuid references auth.users on delete cascade, athlete uuid references auth.users on delete cascade,
 training text check(length(training)<=512), message text not null check(length(btrim(message)) between 1 and 1200),
 primary key(coach,athlete,training));
alter table stride_private.replies enable row level security;
create table stride_private.incidents(day date, category text, occurrences bigint default 1,primary key(day,category));
alter table stride_private.incidents enable row level security;
create function stride_private.actions23(op text, payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); a uuid; s public.stride_coach_schedules; i int; item jsonb; report jsonb;
begin
 if me is null then raise insufficient_privilege; end if;
 if op='incident' and payload->>'kind' in ('sync','app','import','team','storage') then
 insert into stride_private.incidents(day,category) values(current_date,payload->>'kind') on conflict(day,category) do update set occurrences=stride_private.incidents.occurrences+1;
 delete from stride_private.incidents where day<current_date-29;
 return 'true';
 elsif op='health' and public.stride_usage_allowed() is true then
 select coalesce(jsonb_object_agg(category,n),'{}') into report from (select category,sum(occurrences) n from stride_private.incidents where day>=current_date-29 group by category) c;
 return report;
 elsif op='messages' then
 select coalesce(jsonb_object_agg(r.training,r.message),'{}') into report from stride_private.replies r join public.stride_coach_links l on l.coach_id=r.coach and l.athlete_id=r.athlete join public.stride_coaches c on c.user_id=r.coach and c.is_active where r.athlete=me;
 return report;
 elsif op='reply' then
 a:=(payload->>'athlete')::uuid;
 if not exists(select from public.stride_coaches where user_id=me and is_active) or not exists(select from stride_private.team_feedback(a) as f where f.training->>'id'=payload->>'training') then raise insufficient_privilege; end if;
 insert into stride_private.replies values(me,a,payload->>'training',payload->>'message') on conflict(coach,athlete,training) do update set message=excluded.message;
 return 'true';
 elsif op='edit' then
 select * into s from public.stride_coach_schedules where id=(payload->>'id')::uuid and coach_id=me for update;
 if not found or not exists(select from public.stride_coaches where user_id=me and is_active) then raise insufficient_privilege; end if;
 i:=(payload->>'index')::int;
 item:=s.trainings->i;
 if i<0 or item is null or item is distinct from payload->'before' then raise exception 'Ververs het schema'; end if;
 if not coalesce(length(trim(payload->>'name')) between 1 and 100 and (payload->>'date')::date::text=payload->>'date' and payload->>'start' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and length(payload->>'notes')<=4000,false) then raise exception 'Ongeldige training'; end if;
 update public.stride_coach_schedules set trainings=jsonb_set(trainings,array[i::text],item||jsonb_build_object('name',payload->>'name','date',payload->>'date','start',payload->>'start','notes',payload->>'notes','updateId',gen_random_uuid())) where id=s.id;
 insert into stride_private.schedule_notices(athlete_id,schedule_id) select athlete_id,s.id from public.stride_coach_links where coach_id=me and (s.target_athletes is null or athlete_id=any(s.target_athletes)) on conflict do nothing;
 return 'true';
 end if;
 raise insufficient_privilege;
end $$;
create function public.stride_actions23(op text,payload jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select stride_private.actions23(op,payload)$$;
revoke all on function stride_private.actions23(text,jsonb),public.stride_actions23(text,jsonb) from public,anon;
grant execute on function stride_private.actions23(text,jsonb),public.stride_actions23(text,jsonb) to authenticated;
grant insert(target_athletes) on public.stride_coach_schedules to authenticated;
