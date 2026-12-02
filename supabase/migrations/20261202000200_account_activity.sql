create table public.stride_app_opens (
  user_id uuid not null references auth.users on delete cascade,
  visit uuid not null,
  opened_at timestamptz not null default now(),
  primary key(user_id,visit)
);
alter table public.stride_app_opens enable row level security;
revoke all on public.stride_app_opens from public,anon,authenticated;
create function public.stride_open_app(visit_id uuid) returns void language sql security definer set search_path='' as $$
 insert into public.stride_app_opens(user_id,visit) values(auth.uid(),visit_id) on conflict do nothing
$$;
create function public.stride_account_activity(days integer)
returns table(email text,registered timestamptz,opens bigint,last_open timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.stride_usage_allowed() then raise insufficient_privilege; end if;
 if days is null or days not in (7,30,90) then raise exception 'Ongeldige periode'; end if;
 return query select u.email::text,u.created_at,
 count(o.visit) filter(where o.opened_at >= (((now() at time zone 'Europe/Amsterdam')::date-days+1)::timestamp at time zone 'Europe/Amsterdam')),
 max(o.opened_at)
 from auth.users u left join public.stride_app_opens o on u.id=o.user_id
 group by u.id order by 3 desc,4 desc nulls last,u.email;
end
$$;
revoke all on function public.stride_open_app(uuid),public.stride_account_activity(integer) from public,anon;
grant execute on function public.stride_open_app(uuid),public.stride_account_activity(integer) to authenticated;
