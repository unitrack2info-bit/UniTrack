-- One-time repair for the database state shown on 11 December 2026.
-- Run the COMPLETE file as one SQL Editor query in the intended Supabase project.
-- It creates the missing goals and UniAI/notification objects only. It never
-- drops existing data. A preflight check aborts if the actual schema differs.
-- SQL Editor execution does not update Supabase CLI migration history.

begin;

do $preflight$
declare
  object_name text;
  conflicts text[] := array[]::text[];
begin
  if to_regclass('auth.users') is null then
    raise exception 'Repair stopped: auth.users is missing. Confirm the Supabase project.';
  end if;
  if to_regclass('public.result_imports') is null then
    raise exception 'Repair stopped: public.result_imports is missing. Apply or repair the result-import migration first.';
  end if;
  if to_regprocedure('public.set_academic_updated_at()') is null then
    raise exception 'Repair stopped: public.set_academic_updated_at() is missing. Repair the academic-records migration first.';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'result_imports' and column_name = 'id')
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'result_imports' and column_name = 'owner_id') then
    raise exception 'Repair stopped: result_imports does not have the expected columns.';
  end if;
  foreach object_name in array array[
    'public.academic_goals', 'public.grade_scenarios', 'public.ai_daily_usage',
    'public.notifications', 'public.notification_preferences', 'public.notification_email_outbox',
    'public.grade_scenarios_owner_idx', 'public.notifications_owner_created_idx', 'public.notification_email_due_idx'
  ] loop
    if to_regclass(object_name) is not null then conflicts := array_append(conflicts, object_name); end if;
  end loop;
  foreach object_name in array array[
    'public.reserve_ai_request()', 'public.notify_result_confirmed()',
    'public.notify_goal_changed()', 'public.queue_notification_email()',
    'public.claim_notification_email()'
  ] loop
    if to_regprocedure(object_name) is not null then conflicts := array_append(conflicts, object_name); end if;
  end loop;
  if exists (select 1 from pg_catalog.pg_trigger where tgrelid = 'public.result_imports'::regclass and tgname = 'result_confirmed_notification' and not tgisinternal) then
    conflicts := array_append(conflicts, 'public.result_imports.result_confirmed_notification trigger');
  end if;
  if cardinality(conflicts) > 0 then
    raise exception 'Repair stopped: objects already exist: %. Share this error so the partial state can be reviewed.', array_to_string(conflicts, ', ');
  end if;
end
$preflight$;

-- Original goals migration follows.
-- Goal and hypothetical scenario data are separate from confirmed course attempts.
create table public.academic_goals (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  target numeric not null check (target >= 0 and target <= 100),
  remaining_credits integer check (remaining_credits between 0 and 10000),
  updated_at timestamptz not null default now()
);
create table public.grade_scenarios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  courses jsonb not null check (case when jsonb_typeof(courses) = 'array' then jsonb_array_length(courses) between 1 and 50 else false end) check (octet_length(courses::text) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index grade_scenarios_owner_idx on public.grade_scenarios(owner_id, created_at);
alter table public.academic_goals enable row level security;
alter table public.grade_scenarios enable row level security;
revoke all on public.academic_goals, public.grade_scenarios from anon, authenticated;
grant select, insert, update, delete on public.academic_goals, public.grade_scenarios to authenticated;
create policy "Students manage their goal" on public.academic_goals for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Students manage their scenarios" on public.grade_scenarios for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create trigger academic_goals_updated before update on public.academic_goals for each row execute function public.set_academic_updated_at();
create trigger grade_scenarios_updated before update on public.grade_scenarios for each row execute function public.set_academic_updated_at();

-- Original UniAI and notifications migration follows.
-- Atomic daily quota, enforced in the database independently of the app instance.
create table public.ai_daily_usage (
 owner_id uuid not null references auth.users(id) on delete cascade,
 usage_day date not null, request_count integer not null check (request_count between 1 and 20),
 primary key(owner_id, usage_day)
);
alter table public.ai_daily_usage enable row level security;
revoke all on public.ai_daily_usage from public, anon, authenticated;
create function public.reserve_ai_request() returns boolean language plpgsql security definer set search_path = '' as $$
declare reserved integer;
begin
 if auth.uid() is null then return false; end if;
 insert into public.ai_daily_usage as u(owner_id, usage_day, request_count) values (auth.uid(), (now() at time zone 'UTC')::date, 1)
 on conflict (owner_id, usage_day) do update set request_count = u.request_count + 1 where u.request_count < 20
 returning request_count into reserved;
 return reserved is not null;
end $$;
revoke all on function public.reserve_ai_request() from public, anon;
grant execute on function public.reserve_ai_request() to authenticated;

-- In-app events are created atomically with the originating database change.
create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 event_type text not null check (event_type in ('result_confirmed','goal_changed')),
 source_id uuid not null,
 title text not null, body text not null, link text not null,
 read_at timestamptz, dismissed_at timestamptz, created_at timestamptz not null default now(),
 unique(owner_id, event_type, source_id)
);
create index notifications_owner_created_idx on public.notifications(owner_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at, dismissed_at) on public.notifications to authenticated;
create policy "Students read own notifications" on public.notifications for select to authenticated using (owner_id = (select auth.uid()));
create policy "Students update own notification state" on public.notifications for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create function public.notify_result_confirmed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.notifications(owner_id, event_type, source_id, title, body, link)
 values (new.owner_id, 'result_confirmed', new.id, 'Results added', 'Your confirmed results are ready to review.', '/academics')
 on conflict (owner_id, event_type, source_id) do nothing;
 return new;
end $$;
create trigger result_confirmed_notification after insert on public.result_imports for each row execute function public.notify_result_confirmed();
create function public.notify_goal_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if tg_op = 'INSERT' or old.target is distinct from new.target or old.remaining_credits is distinct from new.remaining_credits then
   insert into public.notifications(owner_id, event_type, source_id, title, body, link)
   values (new.owner_id, 'goal_changed', gen_random_uuid(), 'Goal updated', 'Your goal is ready to review.', '/goals');
 end if;
 return new;
end $$;
create trigger goal_changed_notification after insert or update on public.academic_goals for each row execute function public.notify_goal_changed();
revoke all on function public.notify_result_confirmed() from public, anon, authenticated;
revoke all on function public.notify_goal_changed() from public, anon, authenticated;

-- Transactional email outbox for explicitly opted-in result/goal updates only.
create table public.notification_preferences (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 email_updates boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from public, anon, authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
create policy "Students manage their notification preferences" on public.notification_preferences for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create trigger notification_preferences_updated before update on public.notification_preferences for each row execute function public.set_academic_updated_at();
create table public.notification_email_outbox (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 notification_id uuid not null unique references public.notifications(id) on delete cascade,
 status text not null default 'pending' check (status in ('pending','processing','sent','suppressed','expired')),
 attempts integer not null default 0,
 next_attempt_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.notification_email_outbox enable row level security;
grant select, update on public.notification_email_outbox to service_role;
grant select on public.notification_preferences to service_role;
revoke all on public.notification_email_outbox from public, anon, authenticated;
create index notification_email_due_idx on public.notification_email_outbox(status, next_attempt_at);
create function public.queue_notification_email() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if exists (select 1 from public.notification_preferences p where p.owner_id = new.owner_id and p.email_updates) then
  insert into public.notification_email_outbox(owner_id, notification_id) values (new.owner_id, new.id) on conflict (notification_id) do nothing;
 end if;
 return new;
end $$;
create trigger queue_notification_email after insert on public.notifications for each row execute function public.queue_notification_email();
revoke all on function public.queue_notification_email() from public, anon, authenticated;
-- A bounded lease enables retries after a worker crash. Expiry keeps all attempts
-- inside the provider's 24-hour idempotency-key retention window.
create function public.claim_notification_email() returns setof public.notification_email_outbox language plpgsql security definer set search_path = '' as $$
begin
 update public.notification_email_outbox set status = 'expired', updated_at = now() where status in ('pending','processing') and created_at < now() - interval '23 hours';
 return query update public.notification_email_outbox o set status = 'processing', attempts = o.attempts + 1, updated_at = now()
 where o.id = (select j.id from public.notification_email_outbox j where j.created_at >= now() - interval '23 hours' and ((j.status = 'pending' and j.next_attempt_at <= now()) or (j.status = 'processing' and j.updated_at < now() - interval '10 minutes')) order by j.created_at for update skip locked limit 1)
 returning o.*;
end $$;
revoke all on function public.claim_notification_email() from public, anon, authenticated;
grant execute on function public.claim_notification_email() to service_role;

commit;

-- Post-commit check: each value should be true.
select
  to_regclass('public.academic_goals') is not null as academic_goals_ready,
  to_regclass('public.grade_scenarios') is not null as grade_scenarios_ready,
  to_regclass('public.ai_daily_usage') is not null as ai_daily_usage_ready,
  to_regclass('public.notifications') is not null as notifications_ready,
  to_regclass('public.notification_preferences') is not null as notification_preferences_ready,
  to_regclass('public.notification_email_outbox') is not null as notification_email_outbox_ready,
  to_regprocedure('public.reserve_ai_request()') is not null as ai_quota_function_ready,
  to_regprocedure('public.claim_notification_email()') is not null as email_worker_function_ready;
