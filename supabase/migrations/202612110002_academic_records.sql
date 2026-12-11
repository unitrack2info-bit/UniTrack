-- Student-owned semesters and course attempts. Apply after the foundation migration.
create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  academic_session text not null check (length(trim(academic_session)) between 1 and 80),
  name text not null check (length(trim(name)) between 1 and 80),
  sort_order integer not null default 0 check (sort_order between 0 and 9999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create unique index semesters_owner_session_name_idx on public.semesters(owner_id, lower(trim(academic_session)), lower(trim(name)));
create index semesters_owner_order_idx on public.semesters(owner_id, sort_order, created_at);

create table public.course_attempts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null,
  course_code text not null check (length(trim(course_code)) between 1 and 40),
  title text check (length(title) <= 160),
  credits integer check (credits between 0 and 20),
  status text not null check (status in ('planned', 'pending', 'withheld', 'released')),
  grade text check (grade is null or grade ~ '^[A-Z0-9+-]{1,12}$'),
  total_score numeric check (total_score between 0 and 100),
  course_type text check (length(course_type) <= 80),
  notes text check (length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (semester_id, owner_id) references public.semesters(id, owner_id) on delete cascade,
  check ((status = 'released' and grade is not null and credits is not null) or (status <> 'released' and grade is null))
);
create unique index course_attempts_semester_code_idx on public.course_attempts(semester_id, upper(trim(course_code)));
create index course_attempts_owner_semester_idx on public.course_attempts(owner_id, semester_id);

alter table public.semesters enable row level security;
alter table public.course_attempts enable row level security;
revoke all on public.semesters, public.course_attempts from anon, authenticated;
grant select, insert, update, delete on public.semesters, public.course_attempts to authenticated;
create policy "Students manage their semesters" on public.semesters for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Students manage their course attempts" on public.course_attempts for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create function public.set_academic_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger semesters_updated before update on public.semesters for each row execute function public.set_academic_updated_at();
create trigger attempts_updated before update on public.course_attempts for each row execute function public.set_academic_updated_at();
