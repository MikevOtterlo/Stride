begin;
grant insert (user_id,snapshot), update (snapshot,revision,updated_at) on public.stride_user_data to authenticated;
create policy stride_insert_own on public.stride_user_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy stride_update_own on public.stride_user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter function public.stride_save_snapshot(jsonb,bigint) security invoker;
commit;