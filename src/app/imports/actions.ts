"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export type ImportState = { message: string; complete: boolean };
export async function confirmImport(_state: ImportState, form: FormData): Promise<ImportState> {
  const db = await createClient(); const { data: { user } } = await db.auth.getUser();
  if (!user || !user.email_confirmed_at) return { message: "Your session has expired. Sign in again before confirming.", complete: false };
  const semester = String(form.get("semester") || ""), key = String(form.get("key") || ""), raw = String(form.get("rows") || "");
  if (!semester || !/^[0-9a-f-]{36}$/i.test(key) || raw.length > 20000) return { message: "Select a semester and check the import details.", complete: false };
  let rows: unknown;
  try { rows = JSON.parse(raw); } catch { return { message: "Invalid review rows.", complete: false }; }
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 50 || rows.some(r => !r || typeof r.course_code !== "string" || typeof r.credits !== "string" || !/^(0|[1-9][0-9]?)$/.test(r.credits) || Number(r.credits) > 20 || typeof r.grade !== "string" || !r.grade.trim() || typeof r.title !== "string")) return { message: "Selected rows need a course code, whole credits from 0 to 20, and a grade.", complete: false };
  const { data, error } = await db.rpc("confirm_result_import", { p_semester: semester, p_key: key, p_rows: rows });
  if (error) return { message: error.code === "23505" ? "A selected course already exists in this semester, or appears twice. No rows were imported; review the duplicates." : "Import could not be confirmed. Check the selected policy, semester, rows and database migration. Your edits remain here.", complete: false };
  revalidatePath("/academics");
  return { message: data === "already_confirmed" ? "This import was already confirmed; no duplicate records were added." : "Selected rows were confirmed and added to your academic records.", complete: true };
}
