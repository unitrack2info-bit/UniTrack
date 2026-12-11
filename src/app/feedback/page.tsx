import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { submitFeedback } from "./actions";
export default async function Feedback({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/auth");
  const db = await createClient(); const { data: { user } } = await db.auth.getUser(); if (!user || !user.email_confirmed_at) redirect("/auth");
  const { status } = await searchParams;
  return <main className="account-page"><Link className="account-brand" href="/account">← Account</Link><div className="form-card"><p className="eyebrow">FEEDBACK</p><h1>Tell us what you think.</h1><p>Report a calculation issue, request institution support or share an idea.</p>{status && <p className="notice" role="status">{status === "saved" ? "Your feedback was saved." : status === "invalid" ? "Choose a category and enter a message of up to 4,000 characters." : "Feedback could not be saved. Please try again."}</p>}<form action={submitFeedback}><label>Category<select name="category"><option value="calculation">Calculation issue</option><option value="institution">Institution support</option><option value="feature">Feature request</option><option value="other">Other</option></select></label><label>Message<textarea name="message" required maxLength={4000} rows={7}/></label><button className="primary">Submit feedback</button></form><p className="form-hint">Feedback is stored in your account. A support dashboard and response workflow are not available yet.</p></div></main>;
}
