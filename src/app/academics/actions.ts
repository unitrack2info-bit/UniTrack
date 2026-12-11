"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function authenticated() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user || !user.email_confirmed_at) redirect("/auth");
  return { db, user };
}
function fail(message: string): never { redirect(`/academics?message=${encodeURIComponent(message)}`); }
function done(message: string): never { revalidatePath("/academics"); redirect(`/academics?message=${encodeURIComponent(message)}`); }
function text(form: FormData, key: string) { return String(form.get(key) || "").trim(); }
export async function saveSemester(form: FormData) {
  const { db, user } = await authenticated();
  const id = text(form, "id");
  const academic_session = text(form, "academic_session");
  const name = text(form, "name");
  const orderText = text(form, "sort_order");
  const sort_order = orderText ? Number(orderText) : 0;
  if (!academic_session || academic_session.length > 80 || !name || name.length > 80 || !Number.isInteger(sort_order) || sort_order < 0 || sort_order > 9999) fail("Check the semester, session and order fields.");
  const values = { academic_session, name, sort_order };
  const query = id ? db.from("semesters").update(values).eq("id", id).eq("owner_id", user.id) : db.from("semesters").insert({ ...values, owner_id: user.id });
  const { data, error } = await query.select("id");
  if (error || !data?.length) fail(error?.code === "23505" ? "That semester already exists in this session." : "Could not save the semester. Please try again.");
  done("Semester saved.");
}
export async function saveCourse(form: FormData) {
  const { db, user } = await authenticated();
  const id = text(form, "id"), semester_id = text(form, "semester_id"), course_code = text(form, "course_code").replace(/\s+/g, " ").toUpperCase(), title = text(form, "title"), creditText = text(form, "credits"), status = text(form, "status"), rawGrade = text(form, "grade").toUpperCase(), scoreText = text(form, "total_score"), course_type = text(form, "course_type"), notes = text(form, "notes");
  const credits = creditText === "" ? null : Number(creditText);
  const total_score = scoreText === "" ? null : Number(scoreText);
  if (!semester_id || !course_code || course_code.length > 40 || title.length > 160 || course_type.length > 80 || notes.length > 2000 || credits === null || !Number.isInteger(credits) || credits < 0 || credits > 20 || !["planned", "pending", "withheld", "released"].includes(status) || (total_score !== null && (!Number.isFinite(total_score) || total_score < 0 || total_score > 100))) fail("Check the course fields. Credits must be a whole number from 0 to 20.");
  const grade = status === "released" ? rawGrade : null;
  if (status === "released") {
    if (!grade) fail("Choose a grade for a released result.");
    const { data: profile, error: profileError } = await db.from("student_profiles").select("policy_id").eq("user_id", user.id).maybeSingle();
    if (profileError || !profile?.policy_id) fail("Select a grading policy in your account before adding a released result.");
    const { data: policy, error: policyError } = await db.from("grading_policy_versions").select("grade_mappings").eq("id", profile.policy_id).maybeSingle();
    if (policyError || !policy || !Object.prototype.hasOwnProperty.call(policy.grade_mappings, grade)) fail("Choose a grade in your selected policy.");
  }
  const values = { semester_id, course_code, title: title || null, credits, status, grade, total_score, course_type: course_type || null, notes: notes || null };
  const query = id ? db.from("course_attempts").update(values).eq("id", id).eq("owner_id", user.id) : db.from("course_attempts").insert({ ...values, owner_id: user.id });
  const { data, error } = await query.select("id");
  if (error || !data?.length) fail(error?.code === "23505" ? "That course code already exists in this semester. Edit the existing record instead." : "Could not save the course. Please check your entries and try again.");
  done("Course saved.");
}
export async function deleteCourse(form: FormData) {
  const { db, user } = await authenticated();
  const id = text(form, "id");
  if (!id) fail("Course not found.");
  const { data, error } = await db.from("course_attempts").delete().eq("id", id).eq("owner_id", user.id).select("id");
  if (error || !data?.length) fail("Could not delete the course.");
  done("Course deleted.");
}
