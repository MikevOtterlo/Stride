create table stride_private.schedule_notices (
  athlete_id uuid not null references public.stride_coach_links(athlete_id) on delete cascade,
  schedule_id uuid not null references public.stride_coach_schedules(id) on delete cascade,
  primary key (athlete_id, schedule_id)
);
revoke all on stride_private.schedule_notices from public, anon, authenticated;

create function stride_private.queue_schedule_notices() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into stride_private.schedule_notices (athlete_id, schedule_id)
  select l.athlete_id, new.id from public.stride_coach_links l where l.coach_id = new.coach_id;
  return new;
end;
$$;
revoke all on function stride_private.queue_schedule_notices() from public, anon, authenticated;
create trigger stride_queue_schedule_notices after insert on public.stride_coach_schedules
for each row execute function stride_private.queue_schedule_notices();

create function stride_private.claim_schedule_notice() returns jsonb
language sql volatile security definer set search_path = '' as $$
  with next_notice as (
    select n.athlete_id, n.schedule_id
    from stride_private.schedule_notices n
    join public.stride_coach_schedules s on s.id = n.schedule_id
    join public.stride_coach_links l on l.athlete_id = n.athlete_id and l.coach_id = s.coach_id
    where n.athlete_id = (select auth.uid())
      and not exists (select 1 from public.stride_coaches c where c.user_id = n.athlete_id and c.is_active)
    order by s.created_at, s.id limit 1 for update of n skip locked
  ), claimed as (
    delete from stride_private.schedule_notices n using next_notice x
    where n.athlete_id = x.athlete_id and n.schedule_id = x.schedule_id returning n.schedule_id
  )
  select jsonb_build_object('id',s.id,'title',s.title,'trainings',s.trainings)
  from claimed join public.stride_coach_schedules s on s.id = claimed.schedule_id;
$$;

create function public.stride_claim_schedule_notice() returns jsonb
language sql volatile set search_path = '' as $$ select stride_private.claim_schedule_notice(); $$;
revoke all on function stride_private.claim_schedule_notice(), public.stride_claim_schedule_notice() from public, anon, authenticated;
grant execute on function stride_private.claim_schedule_notice(), public.stride_claim_schedule_notice() to authenticated;
