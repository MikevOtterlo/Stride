-- Return a projection of the synced planning only while the caller is the active linked coach.
create function stride_private.athlete_plan(p_athlete uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', t->>'name', 'date', t->>'date', 'start', t->>'start',
      'type', t->>'type', 'strengthDate', t->>'strengthDate', 'strengthGroup', t->>'strengthGroup',
      'completed', jsonb_typeof(t->'log') = 'object',
      'sets', t->'sets', 'strength', t->'strength'
    ) order by t->>'date', t->>'start', t->>'id')
    from jsonb_array_elements(case when jsonb_typeof(d.snapshot->'trainings') = 'array'
      then d.snapshot->'trainings' else '[]'::jsonb end) t
    where jsonb_typeof(t) = 'object'
  ), '[]'::jsonb)
  from public.stride_coach_links l
  join public.stride_coaches c on c.user_id = l.coach_id and c.is_active
  left join public.stride_user_data d on d.user_id = l.athlete_id
  where l.athlete_id = p_athlete and l.coach_id = (select auth.uid());
$$;

create function public.stride_athlete_plan(p_athlete uuid)
returns jsonb
language sql stable security invoker set search_path = ''
as $$ select stride_private.athlete_plan(p_athlete); $$;

revoke all on function stride_private.athlete_plan(uuid), public.stride_athlete_plan(uuid)
  from public, anon, authenticated;
grant execute on function stride_private.athlete_plan(uuid), public.stride_athlete_plan(uuid)
  to authenticated;
