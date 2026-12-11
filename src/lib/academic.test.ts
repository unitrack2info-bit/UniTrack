import { describe, expect, it } from "vitest";
import { calculateGpa, evaluateTarget, type Attempt } from "./academic";
const released = (credits: number | null, gradePoints: number | null): Attempt => ({ credits, gradePoints, status: "released" });
describe("academic calculations", () => {
  it("weights courses and ignores zero-credit courses in the denominator", () => {
    expect(calculateGpa([released(15, 5), released(5, 3), released(0, 0)]).gpa).toBe(4.5);
    expect(calculateGpa([released(0, 0)]).gpa).toBeNull();
  });
  it("excludes incomplete records without treating missing credits as zero", () => {
    const result = calculateGpa([released(null, 5), { credits: 4, gradePoints: null, status: "pending" }]);
    expect(result).toMatchObject({ eligibleCredits: 0, gpa: null, incomplete: true });
  });
  it("validates credit boundaries", () => {
    for (const credits of [-1, 21, 1.5]) expect(() => calculateGpa([released(credits, 5)])).toThrow();
    expect(calculateGpa([released(20, 5)]).gpa).toBe(5);
  });
  it("calculates target feasibility and avoids division by zero", () => {
    expect(evaluateTarget(64 * 3.82, 64, 96, 4.5, 5).requiredGpa).toBeCloseTo(4.9533, 3);
    expect(evaluateTarget(0, 20, 1, 5, 5).feasible).toBe(false);
    expect(evaluateTarget(80, 20, 0, 4, 5).achieved).toBe(true);
  });
});
