-- Calendar events are owner-scoped. All timestamps are stored in UTC.
create extension if not exists btree_gist;
create table public.calendar_events (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (length(trim(title)) between 1 and 160),
 kind text not null check (kind in ('study','exam','assignment','commitment')),
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 status text not null default 'scheduled' check (status in ('scheduled','completed','cancelled')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check (ends_at > starts_at and ends_at <= starts_at + interval '7 days'),
 exclude using gist (owner_id with =, tstzrange(starts_at, ends_at, '[)') with &&) where (status <> 'cancelled')
);
create index calendar_events_owner_start_idx on public.calendar_events(owner_id, starts_at);
alter table public.calendar_events enable row level security;
revoke all on public.calendar_events from anon, authenticated;
grant select, insert, update, delete on public.calendar_events to authenticated;
create policy "Students manage their calendar" on public.calendar_events for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create trigger calendar_events_updated before update on public.calendar_events for each row execute function public.set_academic_updated_at();
