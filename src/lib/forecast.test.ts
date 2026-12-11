import { describe, expect, it } from "vitest";
import { evaluateTarget, forecast } from "./forecast";
const mapping = { A: 5, B: 4, F: 0 };
describe("goal forecasting", () => {
  it("uses full-precision weighted history and future credits", () => {
    expect(forecast(64 * 3.82, 64, [{ credits: 15, grade: "A" }, { credits: 5, grade: "B" }], mapping, 5).projectedGpa).toBeCloseTo((64 * 3.82 + 95) / 84);
    expect(evaluateTarget(64 * 3.82, 64, 96, 4.5, 5).requiredGpa).toBeCloseTo(4.953333333);
  });
  it("handles zero and impossible remaining credits", () => {
    expect(evaluateTarget(60, 20, 0, 4, 5).achieved).toBe(false);
    expect(evaluateTarget(0, 0, 0, 4, 5).achieved).toBeNull();
    expect(evaluateTarget(0, 20, 1, 5, 5).feasible).toBe(false);
    expect(forecast(0, 0, [{ credits: 0, grade: "A" }], mapping, 5).projectedGpa).toBeNull();
  });
  it("rejects missing or invalid future grades and credits", () => {
    expect(() => forecast(0, 0, [{ credits: 1, grade: "C" }], mapping, 5)).toThrow();
    expect(() => forecast(0, 0, [{ credits: 21, grade: "A" }], mapping, 5)).toThrow();
  });
});
