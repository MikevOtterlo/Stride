create schema if not exists stride_private;
revoke all on schema stride_private from public, anon, authenticated;
grant usage on schema stride_private to authenticated;

create table public.stride_coaches (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  pairing_code text not null unique default upper(replace(gen_random_uuid()::text, '-', ''))
);
create table public.stride_coach_links (
  athlete_id uuid primary key references auth.users(id) on delete cascade,
  coach_id uuid not null references public.stride_coaches(user_id) on delete cascade,
  athlete_name text not null check (char_length(btrim(athlete_name)) between 2 and 80),
  check (athlete_id <> coach_id)
);
create index stride_coach_links_coach_idx on public.stride_coach_links(coach_id);

create table public.stride_coach_schedules (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null default auth.uid() references public.stride_coaches(user_id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 120),
  trainings jsonb not null check (
    case when jsonb_typeof(trainings) = 'array'
      then jsonb_array_length(trainings) between 1 and 250 and octet_length(trainings::text) <= 524288
      else false end
  ),
  created_at timestamptz not null default now()
);
create index stride_coach_schedules_coach_idx on public.stride_coach_schedules(coach_id, created_at desc);

alter table public.stride_coaches enable row level security;
alter table public.stride_coach_links enable row level security;
alter table public.stride_coach_schedules enable row level security;
revoke all on public.stride_coaches, public.stride_coach_links, public.stride_coach_schedules from public, anon, authenticated;
grant select on public.stride_coaches, public.stride_coach_links, public.stride_coach_schedules to authenticated;
grant delete on public.stride_coach_links to authenticated;
grant insert (id, title, trainings) on public.stride_coach_schedules to authenticated;

create policy stride_coaches_own on public.stride_coaches for select to authenticated using ((select auth.uid()) = user_id);
create policy stride_links_own on public.stride_coach_links for select to authenticated using ((select auth.uid()) in (athlete_id, coach_id));
create policy stride_links_unlink on public.stride_coach_links for delete to authenticated using ((select auth.uid()) in (athlete_id, coach_id));
create policy stride_schedules_read on public.stride_coach_schedules for select to authenticated
  using ((select auth.uid()) = coach_id or exists (
    select 1 from public.stride_coach_links l
    where l.athlete_id = (select auth.uid()) and l.coach_id = stride_coach_schedules.coach_id
  ));
create policy stride_schedules_publish on public.stride_coach_schedules for insert to authenticated
  with check ((select auth.uid()) = coach_id and exists (
    select 1 from public.stride_coaches where user_id = (select auth.uid())
  ));

create function stride_private.enable_coach(p_name text, p_confirm boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare member_id uuid := auth.uid();
begin
  if member_id is null or p_confirm is distinct from true then raise exception 'Bevestig dat je trainer bent.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(member_id::text, 0));
  if exists (select 1 from public.stride_coach_links where athlete_id = member_id) then
    raise exception 'Dit atletenaccount is al gekoppeld aan een trainer.';
  end if;
  insert into public.stride_coaches(user_id, name) values (member_id, btrim(p_name)) on conflict (user_id) do nothing;
end;
$$;

create function stride_private.join_coach(p_code text, p_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  member_id uuid := auth.uid();
  trainer_id uuid;
begin
  if member_id is null then raise exception 'Log eerst in.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(member_id::text, 0));
  if exists (select 1 from public.stride_coaches where user_id = member_id) then raise exception 'Dit account is ingesteld voor een trainer.'; end if;
  if exists (select 1 from public.stride_coach_links where athlete_id = member_id) then raise exception 'Verbreek eerst je bestaande koppeling.'; end if;
  select user_id into trainer_id from public.stride_coaches
    where pairing_code = upper(regexp_replace(p_code, '[[:space:]-]', '', 'g'));
  if trainer_id is null then raise exception 'Deze koppelcode is ongeldig.'; end if;
  insert into public.stride_coach_links(athlete_id, coach_id, athlete_name) values (member_id, trainer_id, btrim(p_name));
end;
$$;

create function stride_private.linked_coach_name()
returns text language sql stable security definer set search_path = '' as $$
  select c.name from public.stride_coach_links l
  join public.stride_coaches c on c.user_id = l.coach_id
  where l.athlete_id = (select auth.uid());
$$;

-- Keep the existing account snapshot private. Only share the data listed in the pairing screen.
create function stride_private.team_races()
returns table (athlete_id uuid, athlete_name text, meet jsonb)
language sql stable security definer set search_path = '' as $$
  select l.athlete_id, l.athlete_name, jsonb_build_object(
    'id', r->>'id', 'date', r->>'date', 'name', r->>'name',
    'event', r->>'event', 'place', r->>'place', 'time', r->>'time'
  )
  from public.stride_coach_links l
  join public.stride_user_data d on d.user_id = l.athlete_id
  cross join lateral jsonb_array_elements(case when jsonb_typeof(d.snapshot->'races') = 'array' then d.snapshot->'races' else '[]'::jsonb end) r
  where l.coach_id = (select auth.uid()) and jsonb_typeof(r) = 'object'
  order by r->>'date', r->>'time', l.athlete_name, r->>'id';
$$;

create function stride_private.team_feedback(p_athlete uuid)
returns table (training jsonb)
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', t->>'id', 'name', t->>'name', 'date', t->>'date', 'start', t->>'start',
    'sets', t->'sets', 'strength', t->'strength', 'log', t->'log',
    'weights', coalesce((
      select jsonb_agg(jsonb_build_object(
        'exercise', w->>'exercise', 'sets', w->'sets', 'reps', w->'reps',
        'mode', w->>'mode', 'kg', w->'kg', 'note', w->>'note'
      ) order by w->>'created')
      from jsonb_array_elements(case when jsonb_typeof(d.snapshot->'weights') = 'array' then d.snapshot->'weights' else '[]'::jsonb end) w
      where w->>'trainingId' = t->>'id'
    ), '[]'::jsonb)
  )
  from public.stride_coach_links l
  join public.stride_user_data d on d.user_id = l.athlete_id
  cross join lateral jsonb_array_elements(case when jsonb_typeof(d.snapshot->'trainings') = 'array' then d.snapshot->'trainings' else '[]'::jsonb end) t
  where l.coach_id = (select auth.uid()) and l.athlete_id = p_athlete and jsonb_typeof(t->'log') = 'object'
  order by t->>'date' desc, t->>'start' desc, t->>'id';
$$;

create function public.stride_enable_coach(p_name text, p_confirm boolean)
returns void language sql set search_path = '' as $$ select stride_private.enable_coach(p_name, p_confirm); $$;
create function public.stride_join_coach(p_code text, p_name text)
returns void language sql set search_path = '' as $$ select stride_private.join_coach(p_code, p_name); $$;
create function public.stride_linked_coach_name()
returns text language sql stable set search_path = '' as $$ select stride_private.linked_coach_name(); $$;
create function public.stride_team_races()
returns table (athlete_id uuid, athlete_name text, meet jsonb) language sql stable set search_path = '' as $$ select * from stride_private.team_races(); $$;
create function public.stride_team_feedback(p_athlete uuid)
returns table (training jsonb) language sql stable set search_path = '' as $$ select * from stride_private.team_feedback(p_athlete); $$;

revoke all on function stride_private.enable_coach(text, boolean), stride_private.join_coach(text, text),
  stride_private.linked_coach_name(), stride_private.team_races(), stride_private.team_feedback(uuid),
  public.stride_enable_coach(text, boolean), public.stride_join_coach(text, text),
  public.stride_linked_coach_name(), public.stride_team_races(), public.stride_team_feedback(uuid) from public, anon, authenticated;
grant execute on function stride_private.enable_coach(text, boolean), stride_private.join_coach(text, text),
  stride_private.linked_coach_name(), stride_private.team_races(), stride_private.team_feedback(uuid),
  public.stride_enable_coach(text, boolean), public.stride_join_coach(text, text),
  public.stride_linked_coach_name(), public.stride_team_races(), public.stride_team_feedback(uuid) to authenticated;
