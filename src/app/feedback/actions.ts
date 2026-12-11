"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function submitFeedback(form: FormData) {
  const db = await createClient(); const { data: { user } } = await db.auth.getUser(); if (!user || !user.email_confirmed_at) redirect("/auth");
  const category = String(form.get("category") || ""), message = String(form.get("message") || "").trim();
  if (!["calculation", "institution", "feature", "other"].includes(category) || !message || message.length > 4000) redirect("/feedback?status=invalid");
  const { error } = await db.from("feedback").insert({ owner_id: user.id, category, message });
  redirect(error ? "/feedback?status=error" : "/feedback?status=saved");
}
