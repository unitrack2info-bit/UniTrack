import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { allRows } from "@/lib/supabase/records";
import { summarizeRecords, type Semester, type CourseRecord, type GradingPolicy } from "@/lib/records";
import { evaluateTarget } from "@/lib/forecast";
import { saveGoal } from "./actions";
import { ScenarioPlanner } from "./scenario-planner";
type Goal = { target: number; remaining_credits: number | null };
type Scenario = { id: string; name: string; courses: unknown };
export default async function Goals({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/auth");
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user || !user.email_confirmed_at) redirect("/auth");
  const { message } = await searchParams;
  let semesters: Semester[], records: CourseRecord[], policy: GradingPolicy | null = null, goal: Goal | null, scenarios: Scenario[];
  try {
    const [semesterRows, courseRows, profile, goalResult, saved] = await Promise.all([
      allRows<Semester>(db, "semesters", user.id), allRows<CourseRecord>(db, "course_attempts", user.id),
      db.from("student_profiles").select("policy_id").eq("user_id", user.id).maybeSingle(),
      db.from("academic_goals").select("target, remaining_credits").eq("owner_id", user.id).maybeSingle(), allRows<Scenario>(db, "grade_scenarios", user.id)
    ]);
    if (profile.error || goalResult.error) throw new Error("Could not load goals");
    semesters = semesterRows; records = courseRows; goal = goalResult.data as Goal | null; scenarios = saved;
    if (profile.data?.policy_id) {
      const result = await db.from("grading_policy_versions").select("id, name, version, is_verified, scale_max, grade_mappings, repeat_rule").eq("id", profile.data.policy_id).maybeSingle();
      if (result.error || !result.data) throw new Error("Policy unavailable");
      policy = result.data as GradingPolicy;
    }
  } catch { return <main className="account-page"><Link href="/academics">← Academics</Link><div className="form-card"><h1>Goals unavailable</h1><p>We couldn’t load all the data needed to calculate a forecast. Check that the latest database migration is applied and try again.</p></div></main>; }
  if (!policy) return <main className="account-page"><Link href="/account">← Account</Link><div className="form-card"><h1>Choose a grading policy</h1><p>Select a policy in your account before setting a target or exploring scenarios.</p><Link className="secondary" href="/account">Open account</Link></div></main>;
  const maximum = Number(policy.scale_max);
  const summary = summarizeRecords(semesters, records, policy);
  const blocked = summary.repeatCodes.length > 0 || summary.missingGrades.length > 0;
  const invalidTarget = goal !== null && (!Number.isFinite(Number(goal.target)) || Number(goal.target) > maximum || Number(goal.target) < 0);
  const assessment = goal && goal.remaining_credits !== null && !blocked && !invalidTarget ? evaluateTarget(summary.total.weightedPoints, summary.total.eligibleCredits, Number(goal.remaining_credits), Number(goal.target), maximum) : null;
  return <main className="account-page goals-page"><div className="account-nav"><Link className="account-brand" href="/academics">← Academics</Link><Link href="/account">Account</Link></div><div className="account-header"><p className="eyebrow">GOALS &amp; PREDICTIONS</p><h1>Plan your next chapter.</h1><p>Explore the numbers behind your goal. Every outcome is a scenario, not a guarantee.</p></div>{message && <p className="notice" role="status">{message}</p>}{blocked && <p className="notice" role="status">Forecasts are unavailable until the records are reviewed: {summary.repeatCodes.length > 0 && `repeated course codes (${summary.repeatCodes.join(", ")}) need a supported repeat policy. `}{summary.missingGrades.length > 0 && `grades missing from this policy (${summary.missingGrades.join(", ")}) need a matching policy.`} <Link href="/academics"><strong>Review records →</strong></Link></p>}{summary.total.incomplete && !blocked && <p className="notice">Your records include planned, pending or withheld courses. Forecasts use released results only; include the remaining GPA-eligible credits you expect to complete.</p>}<section className="form-card record-summary"><div><p className="eyebrow">YOUR BASELINE</p><strong className="summary-number">{blocked || summary.total.gpa === null ? "Not available" : summary.total.gpa.toFixed(2)}</strong><p>From {summary.total.eligibleCredits} released GPA-eligible credits · {policy.name} v{policy.version} · {policy.is_verified ? "Verified" : "Custom, unverified"}.</p></div><p>All forecasts assume historical attempts stay unchanged and the selected policy applies throughout.</p></section>
  <div className="account-grid goal-grid"><section className="form-card"><p className="eyebrow">YOUR TARGET</p><h2>Set a CGPA goal</h2><p>Enter the GPA-eligible credits still to come. Leave them blank if you don’t know yet.</p><form action={saveGoal}><label>Target CGPA <span>0–{maximum}</span><input name="target" type="number" min="0" max={maximum} step="any" required defaultValue={goal?.target ?? ""}/></label><label>Remaining credits <span>optional</span><input name="remaining" type="number" min="0" max="10000" step="1" defaultValue={goal?.remaining_credits ?? ""}/></label><button className="primary">Save goal</button></form></section><section className="form-card goal-outcome"><p className="eyebrow">YOUR ROAD AHEAD</p><h2>What you’ll need</h2>{!goal ? <p>Save a target to see what it could take to reach it.</p> : invalidTarget ? <p>The saved target exceeds your current grading scale. Update it for this policy.</p> : blocked ? <p>Review the record issues above to calculate this goal.</p> : goal.remaining_credits === null ? <p>Enter your remaining GPA-eligible credits to evaluate this target.</p> : assessment?.requiredGpa !== null && assessment?.requiredGpa !== undefined ? <><strong className="summary-number">{Math.max(0, assessment.requiredGpa).toFixed(4)}</strong><p>Approximate required average future GPA on a {maximum.toFixed(2)} scale.</p><p>{assessment.feasible ? assessment.requiredGpa <= 0 ? "Your released results already put you on track under these assumptions, even with zero future points." : "This target is not ruled out by the scale maximum. Available grades and course credits may change what is achievable." : "This target is mathematically unreachable under these assumptions because the required average exceeds the scale maximum."}</p></> : assessment?.achieved === null ? <p>There are no eligible completed credits and no remaining credits, so the target cannot be evaluated.</p> : <p>{assessment?.achieved ? "Your current CGPA has reached the target." : "Your current CGPA has not reached the target."} No remaining credits were entered.</p>}<p className="form-hint">The calculation assumes no changes to past results, no future repeat replacements, and uses the scale maximum as a theoretical ceiling.</p></section></div><ScenarioPlanner points={summary.total.weightedPoints} completed={summary.total.eligibleCredits} maximum={maximum} mappings={policy.grade_mappings} saved={scenarios} blocked={blocked}/></main>;
}
