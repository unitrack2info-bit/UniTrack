import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
function authorized(actual: string | null, secret: string | undefined) {
 if (!secret || !actual) return false;
 const a = Buffer.from(actual), b = Buffer.from(`Bearer ${secret}`);
 return a.length === b.length && timingSafeEqual(a, b);
}
export async function GET(request: Request) {
 if (!authorized(request.headers.get("authorization"), process.env.CRON_SECRET)) return new Response("Unauthorized", { status: 401 });
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL, serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY, apiKey = process.env.RESEND_API_KEY, from = process.env.NOTIFICATION_FROM, appUrl = process.env.APP_URL;
 if (!url || !serviceKey || !apiKey || !from || !appUrl) return new Response("Delivery not configured", { status: 503 });
 let origin: string; try { const parsed = new URL(appUrl); if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new Error(); origin = parsed.origin; } catch { return new Response("Invalid application URL", { status: 503 }); }
 const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
 let processed = 0;
 for (let index = 0; index < 3; index++) {
  const claimed = await db.rpc("claim_notification_email");
  if (claimed.error) return Response.json({ error: "Unable to claim delivery" }, { status: 503 });
  const job = claimed.data?.[0] as { id: string; owner_id: string; attempts: number } | undefined;
  if (!job) break;
  const [preference, account] = await Promise.all([db.from("notification_preferences").select("email_updates").eq("owner_id", job.owner_id).maybeSingle(), db.auth.admin.getUserById(job.owner_id)]);
  if (preference.error || account.error) {
    await db.from("notification_email_outbox").update({ status: "pending", next_attempt_at: new Date(Date.now() + 15 * 60000).toISOString(), updated_at: new Date().toISOString() }).eq("id", job.id).eq("status", "processing");
    continue;
  }
  if (!preference.data?.email_updates || !account.data.user?.email || !account.data.user.email_confirmed_at) {
    await db.from("notification_email_outbox").update({ status: "suppressed", updated_at: new Date().toISOString() }).eq("id", job.id).eq("status", "processing");
    processed++; continue;
  }
  let status: "sent" | "pending" | "suppressed" = "pending";
  try {
   const sent = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `unitrack-notification/${job.id}` }, body: JSON.stringify({ from, to: [account.data.user.email], subject: "A UniTrack update is ready", text: `You have a new UniTrack update. Sign in to view it: ${origin}/notifications\n\nTo stop these updates, change your email preference in UniTrack.` }), signal: AbortSignal.timeout(15000), cache: "no-store" });
   if (sent.ok) status = "sent";
   else if (sent.status !== 429 && sent.status < 500) status = "suppressed";
  } catch { /* Retry with the same provider idempotency key inside its retention window. */ }
  const delayMinutes = Math.min(60, 2 ** Math.min(job.attempts, 6));
  await db.from("notification_email_outbox").update({ status, updated_at: new Date().toISOString(), next_attempt_at: new Date(Date.now() + delayMinutes * 60000).toISOString() }).eq("id", job.id).eq("status", "processing");
  processed++;
 }
 return Response.json({ processed }, { headers: { "Cache-Control": "no-store" } });
}
