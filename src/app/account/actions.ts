"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function authenticated() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user || !user.email_confirmed_at) redirect("/auth");
  return { db, user };
}
function fail(message: string): never { redirect(`/account?message=${encodeURIComponent(message)}`); }
export async function saveProfile(form: FormData) {
  const { db, user } = await authenticated();
  const institution = String(form.get("institution") || "").trim();
  const programme = String(form.get("programme") || "").trim();
  const level = String(form.get("level") || "").trim();
  const policyId = String(form.get("policy_id") || "");
  if (institution.length > 160 || programme.length > 160 || level.length > 60) fail("Profile fields are too long.");
  const { error } = await db.from("student_profiles").upsert({ user_id: user.id, institution_name: institution || null, programme: programme || null, level: level || null, policy_id: policyId || null });
  if (error) fail("Could not save your profile. Check your policy selection and try again.");
  redirect("/account?message=Profile%20saved.");
}
export async function createPolicy(form: FormData) {
  const { db } = await authenticated();
  const institution = String(form.get("policy_institution") || "").trim();
  const name = String(form.get("policy_name") || "").trim();
  const maxText = String(form.get("scale_max") || "").trim();
  const repeatRule = String(form.get("repeat_rule") || "unspecified");
  if (!["unspecified", "all_attempts", "latest_attempt"].includes(repeatRule)) fail("Choose a valid repeat rule.");
  const mappingsText = String(form.get("mappings") || "");
  const scaleMax = Number(maxText);
  if (!institution || institution.length > 160 || !name || name.length > 100 || !maxText || !Number.isFinite(scaleMax) || scaleMax <= 0 || scaleMax > 100 || mappingsText.length > 2000) fail("Check the policy name, institution, scale maximum, and grade mappings.");
  const lines = mappingsText.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const mappings: Record<string, number> = {};
  for (const line of lines) {
    const match = /^([A-Za-z0-9+\-]{1,12})\s*=\s*(\d+(?:\.\d+)?)$/.exec(line);
    if (!match || Number(match[2]) > scaleMax || Object.hasOwn(mappings, match[1].toUpperCase())) fail("Use one unique grade=points mapping per line, within the scale maximum.");
    mappings[match[1].toUpperCase()] = Number(match[2]);
  }
  if (!lines.length || lines.length > 30) fail("Enter between 1 and 30 grade mappings.");
  const { error } = await db.rpc("create_custom_policy", { p_institution: institution, p_name: name, p_scale_max: scaleMax, p_mappings: mappings, p_repeat_rule: repeatRule });
  if (error) fail("Could not create the policy. Check the values and try again.");
  redirect("/account?message=Custom%20policy%20created.%20Select%20it%20and%20save%20your%20profile.");
}
