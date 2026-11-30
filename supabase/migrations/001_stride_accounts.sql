-- STRIDE 4.0: private, versioned cloud snapshots.
-- Apply in the dedicated STRIDE Supabase project, not in an unrelated database.
begin;
create table if not exists public.stride_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and octet_length(snapshot::text) <= 2097152
  ),
  revision bigint not null default 1 check (revision >= 1),
  updated_at timestamptz not null default now()
);
alter table public.stride_user_data enable row level security;
revoke all on table public.stride_user_data from public, anon, authenticated;
grant select on table public.stride_user_data to authenticated;
drop policy if exists stride_read_own on public.stride_user_data;
create policy stride_read_own on public.stride_user_data
  for select to authenticated using ((select auth.uid()) = user_id);

-- expected_revision = 0 creates a first snapshot. Subsequent writes must match
-- the latest revision. This prevents a stale device overwriting newer data.
create or replace function public.stride_save_snapshot(
  p_snapshot jsonb, p_expected_revision bigint
) returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_revision bigint;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_expected_revision is null or p_expected_revision < 0
     or p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object'
     or octet_length(p_snapshot::text) > 2097152
     or jsonb_typeof(p_snapshot->'trainings') is distinct from 'array'
     or jsonb_typeof(p_snapshot->'weights') is distinct from 'array' then
    raise exception 'Invalid STRIDE snapshot' using errcode = '22023';
  end if;
  if p_expected_revision = 0 then
    insert into public.stride_user_data(user_id, snapshot)
      values (v_user, p_snapshot)
      on conflict (user_id) do nothing
      returning revision into v_revision;
  else
    update public.stride_user_data
      set snapshot = p_snapshot, revision = revision + 1, updated_at = now()
      where user_id = v_user and revision = p_expected_revision
      returning revision into v_revision;
  end if;
  if v_revision is null then
    raise exception 'STRIDE_SYNC_CONFLICT' using errcode = '40001';
  end if;
  return v_revision;
end;
$$;
revoke all on function public.stride_save_snapshot(jsonb,bigint) from public, anon, authenticated;
grant execute on function public.stride_save_snapshot(jsonb,bigint) to authenticated;
commit;
