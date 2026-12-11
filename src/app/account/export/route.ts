import { createClient } from "@/lib/supabase/server";
import { allRows } from "@/lib/supabase/records";
export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return new Response("Account services unavailable", { status: 503 });
  const db = await createClient(); const { data: { user } } = await db.auth.getUser();
  if (!user || !user.email_confirmed_at) return new Response("Sign in required", { status: 401 });
  try {
    const [profile, ...collections] = await Promise.all([
      db.from("student_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      ...["grading_policy_versions", "semesters", "course_attempts", "academic_goals", "grade_scenarios", "calendar_events", "feedback", "result_imports", "notifications", "notification_preferences"].map(table => allRows(db, table, user.id))
    ]);
    if (profile.error) throw profile.error;
    let selectedPolicy = null;
    if (profile.data?.policy_id) {
      const result = await db.from("grading_policy_versions").select("*").eq("id", profile.data.policy_id).maybeSingle();
      if (result.error || !result.data) throw new Error("Selected policy unavailable");
      selectedPolicy = result.data;
    }
    const data = { exported_at: new Date().toISOString(), account: { id: user.id, email: user.email }, profile: profile.data, selected_policy: selectedPolicy, custom_policies: collections[0], semesters: collections[1], course_attempts: collections[2], goals: collections[3], scenarios: collections[4], calendar_events: collections[5], feedback: collections[6], result_imports: collections[7], notifications: collections[8], notification_preferences: collections[9] };
    return new Response(JSON.stringify(data, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": "attachment; filename=unitrack-export.json", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Unable to export complete records. Please try again.", { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
