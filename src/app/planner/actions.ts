"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
async function context() { const db = await createClient(); const { data: { user } } = await db.auth.getUser(); if (!user || !user.email_confirmed_at) redirect("/auth"); return { db, user }; }
function fail(message: string): never { redirect(`/planner?message=${encodeURIComponent(message)}`); }
function done(message: string): never { revalidatePath("/planner"); redirect(`/planner?message=${encodeURIComponent(message)}`); }
function utc(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value ? date : null;
}
export async function addEvent(form: FormData) {
  const { db, user } = await context();
  const title = String(form.get("title") || "").trim(), kind = String(form.get("kind") || "");
  const start = utc(String(form.get("start") || "")), end = utc(String(form.get("end") || ""));
  if (!title || title.length > 160 || !["study", "exam", "assignment", "commitment"].includes(kind) || !start || !end || end.getTime() <= start.getTime() || end.getTime() - start.getTime() > 7 * 86400000) fail("Check the event details and UTC times. End must follow start within seven days.");
  const { error } = await db.from("calendar_events").insert({ owner_id: user.id, title, kind, starts_at: start.toISOString(), ends_at: end.toISOString() });
  if (error) fail(error.code === "23P01" ? "That time overlaps an existing event. Choose another time." : "Could not save the event. Check your calendar setup and try again.");
  done("Event added to your calendar.");
}
export async function changeEvent(form: FormData) {
  const { db, user } = await context(); const id = String(form.get("id") || ""), status = String(form.get("status") || "");
  if (!["completed", "cancelled", "scheduled"].includes(status)) fail("Invalid event status.");
  const { error, data } = await db.from("calendar_events").update({ status }).eq("id", id).eq("owner_id", user.id).select("id");
  if (error || !data?.length) fail(error?.code === "23P01" ? "This event overlaps another event and cannot be restored." : "Could not update the event.");
  done("Event updated.");
}
