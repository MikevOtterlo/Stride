create table stride_private.athlete_quote_dec04 (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on stride_private.athlete_quote_dec04 from public, anon, authenticated;

insert into stride_private.athlete_quote_dec04 (user_id)
select u.id from auth.users u
where not exists (select 1 from public.stride_coaches c where c.user_id = u.id and c.is_active);

create function stride_private.athlete_quote_dec04_pending(acknowledge boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  member uuid := auth.uid();
begin
  if member is null or exists (select 1 from public.stride_coaches where user_id = member and is_active) then
    return false;
  end if;
  if acknowledge then
    delete from stride_private.athlete_quote_dec04 where user_id = member;
  end if;
  return exists (select 1 from stride_private.athlete_quote_dec04 where user_id = member);
end;
$$;

create function public.stride_athlete_quote_dec04(acknowledge boolean default false)
returns boolean language sql set search_path = '' as $$
  select stride_private.athlete_quote_dec04_pending(acknowledge);
$$;
revoke all on function stride_private.athlete_quote_dec04_pending(boolean), public.stride_athlete_quote_dec04(boolean) from public, anon, authenticated;
grant execute on function stride_private.athlete_quote_dec04_pending(boolean), public.stride_athlete_quote_dec04(boolean) to authenticated;
