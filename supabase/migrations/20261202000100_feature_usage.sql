create table public.stride_usage_admins (
  user_id uuid primary key references auth.users on delete cascade
);
create table public.stride_feature_counts (
  day date not null, user_id uuid not null references auth.users on delete cascade,
  feature text not null, uses bigint not null, primary key(day,user_id,feature)
);
alter table public.stride_usage_admins enable row level security;
alter table public.stride_feature_counts enable row level security;
revoke all on public.stride_usage_admins,public.stride_feature_counts from public,anon,authenticated;

create function public.stride_usage_allowed() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.stride_usage_admins where user_id=auth.uid())
$$;
create function public.stride_record_feature(f text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.stride_usage_allowed() or f is null or f <> all(array['today','plan','scheduleImport','log','pace','race','core','team','settings','trainer','athleteDashboard','trainingOpen','logOpen','weights','coreVideos']) then return; end if;
 insert into public.stride_feature_counts(day,user_id,feature,uses)
 values ((now() at time zone 'Europe/Amsterdam')::date,auth.uid(),f,1)
 on conflict(day,user_id,feature) do update set uses=stride_feature_counts.uses+1;
end
$$;
create function public.stride_usage_report(days integer) returns table(feature text,people bigint,uses bigint,accounts bigint) language plpgsql stable security definer set search_path='' as $$
begin
 if not public.stride_usage_allowed() then raise insufficient_privilege; end if;
 if days is null or days not in (7,30,90) then raise exception 'Ongeldige periode'; end if;
 return query with eligible as (select u.id from auth.users u where not exists(select from public.stride_usage_admins a where a.user_id=u.id)),
 totals as (select count(*) n from eligible)
 select c.feature,count(distinct c.user_id),coalesce(sum(c.uses),0)::bigint,t.n from totals t left join
 (select x.* from public.stride_feature_counts x join eligible e on e.id=x.user_id where x.day >= (now() at time zone 'Europe/Amsterdam')::date-days+1) c on true group by c.feature,t.n;
end
$$;
revoke all on function public.stride_usage_allowed(),public.stride_record_feature(text),public.stride_usage_report(integer) from public,anon;
grant execute on function public.stride_usage_allowed(),public.stride_record_feature(text),public.stride_usage_report(integer) to authenticated;
