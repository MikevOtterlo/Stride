CREATE OR REPLACE FUNCTION public.stride_account_dashboard(days integer, account_group text)
 RETURNS TABLE(email text, registered timestamp with time zone, opens bigint, last_open timestamp with time zone, features jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare since_day date := (now() at time zone 'Europe/Amsterdam')::date-days+1;
begin
 if not public.stride_usage_allowed() then raise insufficient_privilege; end if;
 if days is null or days not in (0,1,7,30,90) then raise exception 'Ongeldige periode'; end if;
 if account_group is null or account_group not in ('athlete','trainer') then raise exception 'Ongeldige accountgroep'; end if;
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
 where (exists (select from public.stride_coaches coach where coach.user_id=u.id)) = (account_group='trainer')
 and not exists (select from public.stride_usage_admins a where a.user_id=u.id)
 order by 3 desc,4 desc nulls last,u.email;
end
$function$;
revoke all on function public.stride_account_dashboard(integer,text) from public, anon;
grant execute on function public.stride_account_dashboard(integer,text) to authenticated;

CREATE OR REPLACE FUNCTION public.stride_usage_report(days integer, account_group text)
 RETURNS TABLE(feature text, people bigint, uses bigint, accounts bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not public.stride_usage_allowed() then raise insufficient_privilege; end if;
 if days is null or days not in (0,1,7,30,90) then raise exception 'Ongeldige periode'; end if;
 if account_group is null or account_group not in ('athlete','trainer') then raise exception 'Ongeldige accountgroep'; end if;
 return query with eligible as (select u.id from auth.users u where (exists (select from public.stride_coaches coach where coach.user_id=u.id)) = (account_group='trainer')
 and not exists (select from public.stride_usage_admins a where a.user_id=u.id)),
 totals as (select count(*) n from eligible)
 select c.feature,count(distinct c.user_id),coalesce(sum(c.uses),0)::bigint,t.n from totals t left join
 (select x.* from public.stride_feature_counts x join eligible e on e.id=x.user_id where days=0 or x.day >= (now() at time zone 'Europe/Amsterdam')::date-days+1) c on true group by c.feature,t.n;
end
$function$;
revoke all on function public.stride_usage_report(integer,text) from public, anon;
grant execute on function public.stride_usage_report(integer,text) to authenticated;
