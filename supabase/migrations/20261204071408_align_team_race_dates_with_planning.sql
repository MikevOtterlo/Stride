create or replace function stride_private.team_races()
returns table (athlete_id uuid, athlete_name text, meet jsonb)
language sql stable security definer set search_path = '' as $$
  select l.athlete_id, l.athlete_name, entries.meet
  from public.stride_coach_links l
  join public.stride_user_data d on d.user_id = l.athlete_id
  cross join lateral (
    select jsonb_build_object(
      'id', r->>'id', 'date', coalesce(planned.training->>'date', r->>'date'), 'name', r->>'name',
      'event', r->>'event', 'place', r->>'place', 'time', coalesce(planned.training->>'start', r->>'time')
    ) as meet
    from jsonb_array_elements(case when jsonb_typeof(d.snapshot->'races') = 'array' then d.snapshot->'races' else '[]'::jsonb end) r
    left join lateral jsonb_array_elements(case when jsonb_typeof(d.snapshot->'trainings') = 'array' then d.snapshot->'trainings' else '[]'::jsonb end) planned(training)
      on planned.training->>'type' = 'Wedstrijd' and r->>'id' = 'training:' || (planned.training->>'id')
    where jsonb_typeof(r) = 'object'

    union all

    select jsonb_build_object(
      'id', 'training:' || (t->>'id'), 'date', t->>'date',
      'name', left(coalesce(nullif(btrim(t->>'name'),''), 'Wedstrijd'),120),
      'event', coalesce(left(events.names,120),'Onderdeel nog niet ingevuld'),
      'place', '', 'time', coalesce(t->>'start','')
    )
    from jsonb_array_elements(case when jsonb_typeof(d.snapshot->'trainings') = 'array' then d.snapshot->'trainings' else '[]'::jsonb end) t
    cross join lateral (
      select string_agg(distance || ' m', ' / ' order by first_entry) as names
      from (
        select s->>'distance' as distance, min(ord) as first_entry
        from jsonb_array_elements(case when jsonb_typeof(t->'sets') = 'array' then t->'sets' else '[]'::jsonb end) with ordinality as x(s,ord)
        where s->>'kind' is distinct from 'minutes' and jsonb_typeof(s->'distance') = 'number'
        group by s->>'distance'
      ) distances
    ) events
    where t->>'type' = 'Wedstrijd' and t->>'id' is not null
      and not exists (
        select 1 from jsonb_array_elements(case when jsonb_typeof(d.snapshot->'races') = 'array' then d.snapshot->'races' else '[]'::jsonb end) r
        where r->>'id' = 'training:' || (t->>'id')
      )
  ) entries
  where l.coach_id = (select auth.uid())
  order by entries.meet->>'date', entries.meet->>'time', l.athlete_name, entries.meet->>'id';
$$;
