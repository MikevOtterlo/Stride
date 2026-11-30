create table stride_private.email_confirmation_deferrals (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  check (ended_at is null or ended_at >= started_at)
);

create unique index stride_email_confirmation_one_open_period
  on stride_private.email_confirmation_deferrals ((ended_at is null))
  where ended_at is null;

alter table stride_private.email_confirmation_deferrals enable row level security;
revoke all on stride_private.email_confirmation_deferrals from public, anon, authenticated;

-- Derive the cohort from Auth records without copying addresses. Confirmation
-- mails previously sent, and accounts whose primary provider is OAuth, are excluded.
create view stride_private.deferred_email_confirmation_accounts
with (security_invoker = true) as
select u.id as user_id, u.email, u.created_at as registered_at
from auth.users u
where u.email is not null
  and u.raw_app_meta_data ->> 'provider' = 'email'
  and nullif(u.encrypted_password, '') is not null
  and u.email_confirmed_at is not null
  and u.confirmation_sent_at is null
  and exists (
    select 1
    from stride_private.email_confirmation_deferrals p
    where u.created_at >= p.started_at
      and (p.ended_at is null or u.created_at < p.ended_at)
  );

revoke all on stride_private.deferred_email_confirmation_accounts from public, anon, authenticated;
