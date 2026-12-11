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
