"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { forecast, type FutureCourse } from "@/lib/forecast";
async function context() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user || !user.email_confirmed_at) redirect("/auth");
  const { data: profile, error } = await db.from("student_profiles").select("policy_id").eq("user_id", user.id).maybeSingle();
  if (error || !profile?.policy_id) fail("Select a grading policy in your account first.");
  const { data: policy, error: policyError } = await db.from("grading_policy_versions").select("scale_max, grade_mappings").eq("id", profile.policy_id).maybeSingle();
  if (policyError || !policy) fail("Your grading policy could not be loaded.");
  return { db, user, policy };
}
function fail(message: string): never { redirect(`/goals?message=${encodeURIComponent(message)}`); }
function done(message: string): never { revalidatePath("/goals"); redirect(`/goals?message=${encodeURIComponent(message)}`); }
export async function saveGoal(form: FormData) {
  const { db, user, policy } = await context();
  const targetText = String(form.get("target") || "").trim(), remainingText = String(form.get("remaining") || "").trim();
  const target = Number(targetText), remaining = remainingText === "" ? null : Number(remainingText);
  if (!targetText || !Number.isFinite(target) || target < 0 || target > Number(policy.scale_max) || (remaining !== null && (!Number.isInteger(remaining) || remaining < 0 || remaining > 10000))) fail("Enter a target within your scale and a whole number of remaining credits, or leave credits blank if unknown.");
  const { error } = await db.from("academic_goals").upsert({ owner_id: user.id, target, remaining_credits: remaining });
  if (error) fail("Could not save your goal. Check the database setup and try again.");
  done("Goal saved.");
}
export async function saveScenario(form: FormData) {
  const { db, user, policy } = await context();
  const name = String(form.get("name") || "").trim();
  const raw = String(form.get("courses") || "");
  if (!name || name.length > 100 || raw.length > 5000) fail("Enter a scenario name and valid courses.");
  let courses: FutureCourse[];
  try {
    courses = JSON.parse(raw);
    if (!Array.isArray(courses) || courses.length < 1 || courses.length > 50 || courses.some(course => !course || typeof course !== "object" || typeof course.grade !== "string")) throw new Error();
    forecast(0, 0, courses, policy.grade_mappings, Number(policy.scale_max));
  } catch { fail("Each scenario course needs a valid grade and whole credit units from 0 to 20."); }
  const { error } = await db.from("grade_scenarios").insert({ owner_id: user.id, name, courses: courses.map(({ credits, grade }) => ({ credits, grade })) });
  if (error) fail("Could not save the scenario. Check the database setup and try again.");
  done("Scenario saved separately from your course records.");
}
export async function deleteScenario(form: FormData) {
  const { db, user } = await context();
  const id = String(form.get("id") || "");
  const { data, error } = await db.from("grade_scenarios").delete().eq("owner_id", user.id).eq("id", id).select("id");
  if (error || !data?.length) fail("Could not delete the scenario.");
  done("Scenario deleted.");
}
