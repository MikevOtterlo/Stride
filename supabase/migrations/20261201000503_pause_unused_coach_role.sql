alter table public.stride_coaches add column is_active boolean not null default true;

alter policy stride_coaches_own on public.stride_coaches
  using ((select auth.uid()) = user_id and is_active);

create function stride_private.disable_coach()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare member_id uuid := auth.uid();
begin
  if member_id is null then raise exception 'Log eerst in.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(member_id::text, 0));

  -- Pairing and publishing lock the same row before creating dependents.
  perform 1 from public.stride_coaches where user_id = member_id and is_active for update;
  if not found then return; end if;

  if exists (select 1 from public.stride_coach_links where coach_id = member_id)
     or exists (select 1 from public.stride_coach_schedules where coach_id = member_id) then
    raise exception 'Je trainersrol heeft gekoppelde atleten of gepubliceerde schema’s.';
  end if;

  update public.stride_coaches set is_active = false where user_id = member_id;
end;
$$;

create function public.stride_disable_coach()
returns void
language sql
set search_path = ''
as $$ select stride_private.disable_coach(); $$;

create or replace function stride_private.enable_coach(p_name text, p_confirm boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare member_id uuid := auth.uid();
begin
  if member_id is null or p_confirm is distinct from true then raise exception 'Bevestig dat je trainer bent.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(member_id::text, 0));
  if exists (select 1 from public.stride_coach_links where athlete_id = member_id) then
    raise exception 'Dit atletenaccount is al gekoppeld aan een trainer.';
  end if;
  insert into public.stride_coaches (user_id, name) values (member_id, btrim(p_name))
    on conflict (user_id) do update set
      is_active = true,
      name = excluded.name,
      pairing_code = excluded.pairing_code
    where not stride_coaches.is_active;
end;
$$;

create or replace function stride_private.join_coach(p_code text, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_id uuid := auth.uid();
  trainer_id uuid;
begin
  if member_id is null then raise exception 'Log eerst in.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(member_id::text, 0));
  if exists (select 1 from public.stride_coaches where user_id = member_id and is_active) then
    raise exception 'Dit account is ingesteld voor een trainer.';
  end if;
  if exists (select 1 from public.stride_coach_links where athlete_id = member_id) then
    raise exception 'Verbreek eerst je bestaande koppeling.';
  end if;
  select user_id into trainer_id from public.stride_coaches
    where pairing_code = upper(regexp_replace(p_code, '[[:space:]-]', '', 'g'))
      and is_active
    for share;
  if trainer_id is null then raise exception 'Deze koppelcode is ongeldig.'; end if;
  insert into public.stride_coach_links (athlete_id, coach_id, athlete_name)
    values (member_id, trainer_id, btrim(p_name));
end;
$$;

create function stride_private.check_publishing_coach()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.stride_coaches where user_id = new.coach_id and is_active for share;
  if not found then raise exception 'Je trainersrol staat uit.' using errcode = '42501'; end if;
  return new;
end;
$$;

create trigger stride_require_active_publisher
before insert on public.stride_coach_schedules
for each row execute function stride_private.check_publishing_coach();

revoke all on function stride_private.disable_coach(), public.stride_disable_coach(),
  stride_private.check_publishing_coach() from public, anon, authenticated;
grant execute on function stride_private.disable_coach(), public.stride_disable_coach() to authenticated;
