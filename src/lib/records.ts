import { calculateGpa, type AcademicSummary, type Attempt } from "./academic";
export type Semester = { id: string; academic_session: string; name: string; sort_order: number; created_at: string };
export type CourseRecord = { id: string; semester_id: string; course_code: string; title: string | null; credits: number | null; status: Attempt["status"]; grade: string | null; total_score: number | null; course_type: string | null; notes: string | null };
export type GradingPolicy = { id: string; name: string; version: number; is_verified: boolean; scale_max: number; grade_mappings: Record<string, number>; repeat_rule?: "unspecified" | "all_attempts" | "latest_attempt" };

export function summarizeRecords(semesters: Semester[], records: CourseRecord[], policy: GradingPolicy) {
  const missingGrades = new Set<string>();
  const mapped = records.map(record => {
    const points = record.grade === null ? undefined : policy.grade_mappings[record.grade];
    if (record.status === "released" && (typeof points !== "number" || !Number.isFinite(points) || points < 0 || points > Number(policy.scale_max))) missingGrades.add(record.grade ?? "(missing)");
    return { record, attempt: { credits: record.credits, gradePoints: typeof points === "number" && Number.isFinite(points) && points >= 0 && points <= Number(policy.scale_max) ? points : null, status: record.status } };
  });
  const semesterResults: Record<string, AcademicSummary> = {};
  for (const semester of semesters) semesterResults[semester.id] = calculateGpa(mapped.filter(item => item.record.semester_id === semester.id).map(item => item.attempt));
  const groups = new Map<string, typeof mapped>();
  for (const item of mapped) {
    if (item.record.status !== "released") continue;
    const code = item.record.course_code.trim().replace(/\s+/g, " ").toUpperCase();
    groups.set(code, [...(groups.get(code) || []), item]);
  }
  const repeatCodes = new Set<string>();
  const detectedRepeatCodes = new Set<string>();
  const excluded = new Set<typeof mapped[number]>();
  const orders = new Map(semesters.map(semester => [semester.id, semester.sort_order]));
  for (const [code, attempts] of groups) {
    if (attempts.length < 2) continue;
    detectedRepeatCodes.add(code);
    if (new Set(attempts.map(item => item.record.semester_id)).size !== attempts.length) { repeatCodes.add(code); continue; }
    if (policy.repeat_rule === "all_attempts") continue;
    if (policy.repeat_rule !== "latest_attempt") { repeatCodes.add(code); continue; }
    const attemptOrders = attempts.map(item => orders.get(item.record.semester_id));
    if (attemptOrders.some(order => order === undefined) || new Set(attemptOrders).size !== attempts.length) { repeatCodes.add(code); continue; }
    const latest = Math.max(...attemptOrders as number[]);
    for (const item of attempts) if (orders.get(item.record.semester_id) !== latest) excluded.add(item);
  }
  const calculated = calculateGpa(mapped.filter(item => !excluded.has(item)).map(item => item.attempt));
  const total = repeatCodes.size ? { ...calculated, gpa: null, incomplete: true } : calculated;
  return { semesterResults, total, repeatCodes: [...repeatCodes], detectedRepeatCodes: [...detectedRepeatCodes], missingGrades: [...missingGrades] };
}
