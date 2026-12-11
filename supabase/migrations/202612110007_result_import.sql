-- Only reviewed rows are sent to the database; source documents remain in the browser.
create table public.result_imports (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 semester_id uuid not null,
 idempotency_key uuid not null,
 row_count integer not null check (row_count between 1 and 50),
 created_at timestamptz not null default now(),
 foreign key (semester_id, owner_id) references public.semesters(id, owner_id) on delete cascade,
 unique(owner_id, idempotency_key)
);
alter table public.result_imports enable row level security;
revoke all on public.result_imports from anon, authenticated;
grant select, insert on public.result_imports to authenticated;
create policy "Students read own imports" on public.result_imports for select to authenticated using (owner_id = (select auth.uid()));
create policy "Students create own imports" on public.result_imports for insert to authenticated with check (owner_id = (select auth.uid()));

-- Invoker permissions and the composite foreign key enforce ownership. The function
-- is one transaction: any invalid or duplicate course rolls back the entire import.
create function public.confirm_result_import(p_semester uuid, p_key uuid, p_rows jsonb)
returns text language plpgsql security invoker set search_path = '' as $$
declare item jsonb; import_id uuid; selected_policy jsonb; grade_text text; credit_text text;
begin
  if auth.uid() is null or p_key is null or p_semester is null then raise exception 'Authentication and identifiers required'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or octet_length(p_rows::text) > 20000 then raise exception 'Invalid rows'; end if;
  if jsonb_array_length(p_rows) not between 1 and 50 then raise exception 'Invalid row count'; end if;
  select g.grade_mappings into selected_policy from public.student_profiles s join public.grading_policy_versions g on g.id = s.policy_id where s.user_id = auth.uid();
  if selected_policy is null then raise exception 'Select a grading policy'; end if;
  insert into public.result_imports(owner_id, semester_id, idempotency_key, row_count)
    values (auth.uid(), p_semester, p_key, jsonb_array_length(p_rows)) on conflict (owner_id, idempotency_key) do nothing returning id into import_id;
  if import_id is null then return 'already_confirmed'; end if;
  for item in select value from jsonb_array_elements(p_rows) loop
    grade_text := upper(trim(item->>'grade')); credit_text := item->>'credits';
    if jsonb_typeof(item) <> 'object' or length(trim(coalesce(item->>'course_code',''))) not between 1 and 40 or length(coalesce(item->>'title','')) > 160 or credit_text is null or credit_text !~ '^(0|[1-9][0-9]?)$' or credit_text::integer > 20 or grade_text is null or not (selected_policy ? grade_text) then raise exception 'Invalid import row'; end if;
    insert into public.course_attempts(owner_id, semester_id, course_code, title, credits, status, grade)
      values (auth.uid(), p_semester, upper(trim(item->>'course_code')), nullif(trim(item->>'title'), ''), credit_text::integer, 'released', grade_text);
  end loop;
  return 'confirmed';
end $$;
revoke all on function public.confirm_result_import(uuid, uuid, jsonb) from public, anon;
grant execute on function public.confirm_result_import(uuid, uuid, jsonb) to authenticated;
