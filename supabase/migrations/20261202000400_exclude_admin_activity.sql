create or replace function public.stride_account_dashboard(days integer)
returns table(email text,registered timestamptz,opens bigint,last_open timestamptz,features jsonb)
language plpgsql stable security definer set search_path='' as $$
declare since_day date := (now() at time zone 'Europe/Amsterdam')::date-days+1;
begin
 if not public.stride_usage_allowed() then raise insufficient_privilege; end if;
 if days is null or days not in (0,1,7,30,90) then raise exception 'Ongeldige periode'; end if;
 return query with visits as (
   select user_id,count(*) filter(where days=0 or opened_at >= (since_day::timestamp at time zone 'Europe/Amsterdam')) as n,max(opened_at) as latest
   from public.stride_app_opens group by user_id
 ), counts as (
   select user_id,feature,sum(uses) as n from public.stride_feature_counts
   where days=0 or day >= since_day group by user_id,feature
 ), per_user as (
   select user_id,jsonb_object_agg(feature,n) as totals from counts group by user_id
 )
 select u.email::text,u.created_at,coalesce(v.n,0),v.latest,coalesce(p.totals,'{}'::jsonb)
 from auth.users u left join visits v on v.user_id=u.id left join per_user p on p.user_id=u.id
 where not exists (select from public.stride_usage_admins a where a.user_id=u.id)
 order by 3 desc,4 desc nulls last,u.email;
end
$$;
create or replace function public.stride_open_app(visit_id uuid) returns void language sql security definer set search_path='' as $$
 insert into public.stride_app_opens(user_id,visit) select auth.uid(),visit_id where not public.stride_usage_allowed() on conflict do nothing
$$;
create or replace function public.stride_account_activity(days integer)
returns table(email text,registered timestamptz,opens bigint,last_open timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.stride_usage_allowed() then raise insufficient_privilege; end if;
 if days is null or days not in (7,30,90) then raise exception 'Ongeldige periode'; end if;
 return query select u.email::text,u.created_at,
 count(o.visit) filter(where o.opened_at >= (((now() at time zone 'Europe/Amsterdam')::date-days+1)::timestamp at time zone 'Europe/Amsterdam')),
 max(o.opened_at)
 from auth.users u left join public.stride_app_opens o on u.id=o.user_id
 where not exists (select from public.stride_usage_admins a where a.user_id=u.id)
 group by u.id order by 3 desc,4 desc nulls last,u.email;
end
$$;
create or replace function public.stride_record_feature(f text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.stride_usage_allowed() or f is null or f <> all(array['today','plan','scheduleImport','log','pace','race','core','team','settings','trainer','athleteDashboard','trainingOpen','logOpen','weights','coreVideos']) then return; end if;
 insert into public.stride_feature_counts(day,user_id,feature,uses)
 values ((now() at time zone 'Europe/Amsterdam')::date,auth.uid(),f,1)
 on conflict(day,user_id,feature) do update set uses=stride_feature_counts.uses+1;
end
$$;
