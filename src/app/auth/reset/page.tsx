import Link from "next/link";
import { updatePassword } from "../actions";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
export default async function Reset({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
 if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/auth");
 const db = await createClient(); const { data: { user } } = await db.auth.getUser(); if (!user) redirect("/auth?message=Your%20reset%20session%20has%20expired.");
 const { message } = await searchParams;
 return <main className="account-page"><Link className="account-brand" href="/auth">← Sign in</Link><div className="form-card"><h1>Choose a new password</h1>{message && <p className="notice" role="status">{message}</p>}<form action={updatePassword}><label>New password<input name="password" type="password" minLength={8} required autoComplete="new-password"/></label><label>Confirm password<input name="confirm" type="password" minLength={8} required autoComplete="new-password"/></label><button className="primary">Update password</button></form></div></main>;
}
