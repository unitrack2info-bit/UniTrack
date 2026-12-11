"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function changeNotification(form: FormData) {
 const db = await createClient(); const { data: { user } } = await db.auth.getUser(); if (!user || !user.email_confirmed_at) redirect("/auth");
 const id = String(form.get("id") || ""), action = String(form.get("action") || "");
 if (!id || !["read","unread","dismiss"].includes(action)) redirect("/notifications?message=Invalid%20request.");
 const change = action === "read" ? { read_at: new Date().toISOString() } : action === "unread" ? { read_at: null } : { dismissed_at: new Date().toISOString() };
 const { data, error } = await db.from("notifications").update(change).eq("owner_id", user.id).eq("id", id).select("id");
 if (error || !data?.length) redirect("/notifications?message=Could%20not%20update%20notification.");
 revalidatePath("/notifications"); redirect("/notifications");
}

export async function saveNotificationPreferences(form: FormData) {
 const db = await createClient(); const { data: { user } } = await db.auth.getUser(); if (!user || !user.email_confirmed_at) redirect("/auth");
 const { error } = await db.from("notification_preferences").upsert({ owner_id: user.id, email_updates: form.get("email_updates") === "on" });
 if (error) redirect("/notifications?message=Could%20not%20save%20preferences.");
 revalidatePath("/notifications"); redirect("/notifications?message=Preferences%20saved.");
}
