import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Chat } from "./chat";
export default async function UniAI() {
 if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/auth");
 const db = await createClient(); const { data: { user } } = await db.auth.getUser(); if (!user || !user.email_confirmed_at) redirect("/auth");
 return <main className="account-page"><div className="account-nav"><Link className="account-brand" href="/account">← Account</Link><Link href="/goals">Goals &amp; scenarios</Link></div><div className="account-header"><p className="eyebrow">UNIAI</p><h1>Ask your academic companion.</h1><p>Explore study questions and make sense of your options.</p></div><Chat configured={!!(process.env.GEMINI_API_KEY)}/></main>;
}
