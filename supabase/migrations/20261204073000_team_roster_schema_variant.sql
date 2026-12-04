create function stride_private.team_roster()
returns table (athlete_id uuid, athlete_name text, schema_variant text)
language sql stable security definer set search_path = '' as $$
  select l.athlete_id, l.athlete_name,
    case when d.snapshot is null then null
         when d.snapshot->>'importGroup' = 'u20' then 'u20'
         else 'general' end
  from public.stride_coach_links l
  left join public.stride_user_data d on d.user_id = l.athlete_id
  where l.coach_id = (select auth.uid())
  order by l.athlete_name, l.athlete_id;
$$;

create function public.stride_team_roster()
returns table (athlete_id uuid, athlete_name text, schema_variant text)
language sql stable set search_path = '' as $$ select * from stride_private.team_roster(); $$;

revoke all on function stride_private.team_roster(), public.stride_team_roster() from public, anon, authenticated;
grant execute on function stride_private.team_roster(), public.stride_team_roster() to authenticated;
