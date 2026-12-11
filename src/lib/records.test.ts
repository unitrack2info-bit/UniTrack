import { describe, expect, it } from "vitest";
import { summarizeRecords, type CourseRecord, type GradingPolicy, type Semester } from "./records";
const semesters: Semester[] = [{ id: "one", academic_session: "2024/25", name: "First", sort_order: 1, created_at: "" }, { id: "two", academic_session: "2024/25", name: "Second", sort_order: 2, created_at: "" }];
const policy: GradingPolicy = { id: "p", name: "Scale", version: 1, is_verified: false, scale_max: 5, grade_mappings: { A: 5, C: 3, F: 0 } };
const row = (semester_id: string, course_code: string, credits: number | null, grade: string | null, status: CourseRecord["status"] = "released"): CourseRecord => ({ id: course_code, semester_id, course_code, credits, grade, status, title: null, total_score: null, course_type: null, notes: null });
describe("semester records", () => {
  it("calculates CGPA using credit-weighted attempts, not average semester GPA", () => {
    const result = summarizeRecords(semesters, [row("one", "A", 15, "A"), row("two", "B", 5, "C"), row("two", "Z", 0, "F")], policy);
    expect(result.semesterResults.one.gpa).toBe(5);
    expect(result.semesterResults.two.gpa).toBe(3);
    expect(result.total.gpa).toBe(4.5);
  });
  it("marks missing mappings and pending grades incomplete", () => {
    const result = summarizeRecords(semesters, [row("one", "A", 3, "B"), row("one", "B", 2, null, "pending")], policy);
    expect(result.missingGrades).toEqual(["B"]);
    expect(result.total).toMatchObject({ incomplete: true, gpa: null });
  });
  it("flags released repeats across semesters without counting pending courses as repeats", () => {
    const result = summarizeRecords(semesters, [row("one", "mth 101", 3, "F"), row("two", "MTH 101", 3, "A"), row("one", "PHY", 2, null, "pending"), row("two", "PHY", 2, "A")], policy);
    expect(result.repeatCodes).toEqual(["MTH 101"]);
    expect(result.total.gpa).toBeNull();
  });
  it("uses all or latest released attempts according to the policy", () => {
    const attempts = [row("one", "MTH", 3, "F"), row("two", "MTH", 3, "A")];
    expect(summarizeRecords(semesters, attempts, { ...policy, repeat_rule: "all_attempts" }).total.gpa).toBe(2.5);
    expect(summarizeRecords(semesters, attempts, { ...policy, repeat_rule: "latest_attempt" }).total.gpa).toBe(5);
    expect(summarizeRecords(semesters, [row("one", "MTH  101", 3, "F"), row("one", "MTH 101", 3, "A")], { ...policy, repeat_rule: "all_attempts" }).total.gpa).toBeNull();
    const tied = [semesters[0], { ...semesters[1], sort_order: 1 }];
    expect(summarizeRecords(tied, attempts, { ...policy, repeat_rule: "latest_attempt" }).total.gpa).toBeNull();
  });
  it("recalculates with a changed policy and returns unavailable for zero credits", () => {
    const rows = [row("one", "A", 0, "F"), row("two", "B", 2, "C")];
    expect(summarizeRecords(semesters, rows, policy).semesterResults.one.gpa).toBeNull();
    expect(summarizeRecords(semesters, rows, { ...policy, grade_mappings: { ...policy.grade_mappings, C: 2 } }).total.gpa).toBe(2);
  });
});
