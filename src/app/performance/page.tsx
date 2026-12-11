import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { allRows } from "@/lib/supabase/records";
import { summarizeRecords, type Semester, type CourseRecord, type GradingPolicy } from "@/lib/records";
import { historicalInsights } from "@/lib/insights";
import { Conversion } from "./conversion";
export default async function Performance() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/auth");
  const db = await createClient(); const { data: { user } } = await db.auth.getUser();
  if (!user || !user.email_confirmed_at) redirect("/auth");
  let semesters: Semester[], records: CourseRecord[], policy: GradingPolicy | null = null;
  try {
    const [s, r, profile] = await Promise.all([allRows<Semester>(db, "semesters", user.id), allRows<CourseRecord>(db, "course_attempts", user.id), db.from("student_profiles").select("policy_id").eq("user_id", user.id).maybeSingle()]);
    if (profile.error) throw profile.error; semesters = s; records = r;
    if (profile.data?.policy_id) { const p = await db.from("grading_policy_versions").select("id, name, version, is_verified, scale_max, grade_mappings, repeat_rule").eq("id", profile.data.policy_id).maybeSingle(); if (p.error || !p.data) throw new Error(); policy = p.data as GradingPolicy; }
  } catch { return <main className="account-page"><Link href="/account">← Account</Link><div className="form-card"><h1>Performance unavailable</h1><p>We couldn’t load all your records.</p></div></main>; }
  const summary = policy ? summarizeRecords(semesters, records, policy) : null;
  const insights = summary ? historicalInsights(semesters.map(s => ({ name: `${s.academic_session} · ${s.name}`, order: s.sort_order, gpa: summary.semesterResults[s.id].gpa, incomplete: summary.semesterResults[s.id].incomplete }))) : [];
  const initial = policy && Number(policy.scale_max) === 5 && summary?.total.gpa !== null && !summary?.total.incomplete ? summary?.total.gpa ?? null : null;
  return <main className="account-page"><div className="account-nav"><Link className="account-brand" href="/account">← Account</Link><Link href="/academics">Academic records</Link></div><div className="account-header"><p className="eyebrow">PERFORMANCE</p><h1>Understand your progress.</h1><p>Review historical signals and explore a conversion estimate.</p></div><div className="account-grid"><section className="form-card"><p className="eyebrow">HISTORICAL INSIGHTS</p><h2>Signals to review</h2><p>These proposed rules describe past semester results, not your current standing or a prediction. Unique semester order and complete comparable results are required.</p>{!policy ? <p>Select a grading policy to review trends.</p> : insights.length === 0 ? <p>No trend signals found with the available complete records. This is not an assessment of academic standing.</p> : insights.map(insight => <article className="insight" key={insight.id}><h3>{insight.title}</h3><p>{insight.evidence}</p><p>{insight.action}</p><small>Rule {insight.id}</small></article>)}<p className="form-hint">Thresholds are proposed and need pilot validation. We do not infer probation or current course failure.</p></section><Conversion initial={initial}/></div></main>;
}
