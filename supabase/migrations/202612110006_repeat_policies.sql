-- Existing policies remain unspecified until explicitly replaced by a new policy.
alter table public.grading_policy_versions add column repeat_rule text not null default 'unspecified' check (repeat_rule in ('unspecified', 'all_attempts', 'latest_attempt'));
alter function public.create_custom_policy(text, text, numeric, jsonb) rename to create_custom_policy_legacy;
revoke all on function public.create_custom_policy_legacy(text, text, numeric, jsonb) from public, anon, authenticated;
create function public.create_custom_policy(p_institution text, p_name text, p_scale_max numeric, p_mappings jsonb, p_repeat_rule text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  if auth.uid() is null or p_repeat_rule is null or p_repeat_rule not in ('unspecified','all_attempts','latest_attempt') then raise exception 'Invalid repeat rule'; end if;
  result := public.create_custom_policy_legacy(p_institution, p_name, p_scale_max, p_mappings);
  update public.grading_policy_versions set repeat_rule = p_repeat_rule where id = result and owner_id = auth.uid();
  return result;
end $$;
revoke all on function public.create_custom_policy(text, text, numeric, jsonb, text) from public, anon;
grant execute on function public.create_custom_policy(text, text, numeric, jsonb, text) to authenticated;
