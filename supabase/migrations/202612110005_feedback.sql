create table public.feedback (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 category text not null check (category in ('calculation','institution','feature','other')),
 message text not null check (length(trim(message)) between 1 and 4000),
 created_at timestamptz not null default now()
);
create index feedback_owner_idx on public.feedback(owner_id, created_at);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select, insert on public.feedback to authenticated;
create policy "Students read their feedback" on public.feedback for select to authenticated using (owner_id = (select auth.uid()));
create policy "Students submit feedback" on public.feedback for insert to authenticated with check (owner_id = (select auth.uid()));
