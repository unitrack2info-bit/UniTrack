import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { allRows } from "@/lib/supabase/records";
import type { Semester } from "@/lib/records";
import { ImportReview } from "./review";
export default async function Imports() {
 if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/auth");
 const db = await createClient(); const { data: { user } } = await db.auth.getUser(); if (!user || !user.email_confirmed_at) redirect("/auth");
 try {
   const [semesters, profile] = await Promise.all([allRows<Semester>(db, "semesters", user.id), db.from("student_profiles").select("policy_id").eq("user_id", user.id).maybeSingle()]);
   if (profile.error) throw profile.error;
   if (!profile.data?.policy_id) return <main className="account-page"><Link href="/account">← Account</Link><div className="form-card"><h1>Choose a grading policy</h1><p>Select a policy before importing results.</p></div></main>;
   const policy = await db.from("grading_policy_versions").select("grade_mappings,name,is_verified").eq("id", profile.data.policy_id).maybeSingle();
   if (policy.error || !policy.data) throw new Error();
   return <main className="account-page"><div className="account-nav"><Link className="account-brand" href="/academics">← Academic records</Link><Link href="/account">Account</Link></div><div className="account-header"><p className="eyebrow">RESULT IMPORT</p><h1>Review before you import.</h1><p>Extract from a result image or PDF, then check every selected field against the source.</p></div><ImportReview semesters={semesters} grades={Object.keys(policy.data.grade_mappings)} policyLabel={`${policy.data.name} · ${policy.data.is_verified ? "verified" : "custom, unverified"}`}/></main>;
 } catch { return <main className="account-page"><Link href="/academics">← Academic records</Link><div className="form-card"><h1>Import unavailable</h1><p>We couldn’t load your policy and semesters. Check your database setup.</p></div></main>; }
}
