-- Policy rows are immutable to students. Administrative publication is intentionally
-- a privileged database operation until an audited admin workflow exists.
create extension if not exists pgcrypto;

create table public.grading_policy_versions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  institution_name text not null check (length(trim(institution_name)) between 1 and 160),
  name text not null check (length(trim(name)) between 1 and 100),
  version integer not null default 1 check (version > 0),
  is_verified boolean not null default false,
  scale_max numeric not null check (scale_max > 0 and scale_max <= 100),
  grade_mappings jsonb not null,
  created_at timestamptz not null default now(),
  check ((is_verified and owner_id is null) or (not is_verified and owner_id is not null))
);
create index grading_policy_versions_owner_idx on public.grading_policy_versions(owner_id);

create table public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  institution_name text check (length(institution_name) <= 160),
  programme text check (length(programme) <= 160),
  level text check (length(level) <= 60),
  policy_id uuid references public.grading_policy_versions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.grading_policy_versions enable row level security;
alter table public.student_profiles enable row level security;
revoke all on public.grading_policy_versions, public.student_profiles from anon, authenticated;
grant select on public.grading_policy_versions to authenticated;
grant select, insert, update on public.student_profiles to authenticated;
create policy "Read available policies" on public.grading_policy_versions for select to authenticated using (is_verified or owner_id = (select auth.uid()));
create policy "Read own profile" on public.student_profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "Insert own profile" on public.student_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Update own profile" on public.student_profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- A foreign key alone would allow a caller to reference a private policy by UUID.
create function public.validate_profile_policy() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.policy_id is not null and not exists (
    select 1 from public.grading_policy_versions p where p.id = new.policy_id
      and (p.is_verified or p.owner_id = new.user_id)
      and lower(trim(p.institution_name)) = lower(trim(new.institution_name))
  ) then raise exception 'Policy is unavailable or does not match the institution'; end if;
  new.updated_at := now();
  return new;
end $$;
create trigger validate_profile_policy before insert or update on public.student_profiles for each row execute function public.validate_profile_policy();

-- Security definer writes only an unverified policy for the authenticated caller.
-- No student can update a policy after creation or manufacture a verified policy.
create function public.create_custom_policy(p_institution text, p_name text, p_scale_max numeric, p_mappings jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare entry record; result uuid; entries integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_institution is null or length(trim(p_institution)) not between 1 and 160 or p_name is null or length(trim(p_name)) not between 1 and 100 or p_scale_max is null or p_scale_max <= 0 or p_scale_max > 100 then raise exception 'Invalid policy details'; end if;
  if p_mappings is null or jsonb_typeof(p_mappings) <> 'object' then raise exception 'Invalid mappings'; end if;
  select count(*) into entries from jsonb_object_keys(p_mappings);
  if entries < 1 or entries > 30 then raise exception 'Invalid mapping count'; end if;
  for entry in select key, value from jsonb_each(p_mappings) loop
    if entry.key !~ '^[A-Z0-9+-]{1,12}$' or jsonb_typeof(entry.value) <> 'number' then raise exception 'Invalid grade mapping'; end if;
    if (entry.value #>> '{}')::numeric < 0 or (entry.value #>> '{}')::numeric > p_scale_max then raise exception 'Grade points outside scale'; end if;
  end loop;
  insert into public.grading_policy_versions(owner_id, institution_name, name, scale_max, grade_mappings)
    values (auth.uid(), trim(p_institution), trim(p_name), p_scale_max, p_mappings) returning id into result;
  return result;
end $$;
revoke all on function public.create_custom_policy(text, text, numeric, jsonb) from public, anon;
grant execute on function public.create_custom_policy(text, text, numeric, jsonb) to authenticated;
