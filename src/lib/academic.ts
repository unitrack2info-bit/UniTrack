/** Pure calculations. Callers must supply the applicable, verified policy. */
export type Attempt = { credits: number | null; gradePoints: number | null; status: "planned" | "pending" | "withheld" | "released" };
export type AcademicSummary = { weightedPoints: number; eligibleCredits: number; gpa: number | null; incomplete: boolean };

export function calculateGpa(attempts: Attempt[]): AcademicSummary {
  let weightedPoints = 0;
  let eligibleCredits = 0;
  let incomplete = false;
  for (const attempt of attempts) {
    if (attempt.credits !== null && (!Number.isInteger(attempt.credits) || attempt.credits < 0 || attempt.credits > 20)) throw new RangeError("Credits must be a whole number from 0 to 20.");
    if (attempt.gradePoints !== null && (!Number.isFinite(attempt.gradePoints) || attempt.gradePoints < 0)) throw new RangeError("Grade points must be non-negative.");
    if (attempt.status !== "released" || attempt.credits === null || attempt.gradePoints === null) { incomplete = true; continue; }
    eligibleCredits += attempt.credits;
    weightedPoints += attempt.credits * attempt.gradePoints;
  }
  return { weightedPoints, eligibleCredits, gpa: eligibleCredits === 0 ? null : weightedPoints / eligibleCredits, incomplete };
}

export function evaluateTarget(weightedPoints: number, completedCredits: number, remainingCredits: number, target: number, scaleMaximum: number) {
  if (![weightedPoints, completedCredits, remainingCredits, target, scaleMaximum].every(Number.isFinite) || weightedPoints < 0 || completedCredits < 0 || remainingCredits < 0 || target < 0 || scaleMaximum <= 0 || target > scaleMaximum || weightedPoints > completedCredits * scaleMaximum) throw new RangeError("Invalid target inputs.");
  if (remainingCredits === 0) return { requiredGpa: null, achieved: completedCredits > 0 ? weightedPoints / completedCredits >= target : null, feasible: null };
  const requiredGpa = (target * (completedCredits + remainingCredits) - weightedPoints) / remainingCredits;
  return { requiredGpa, achieved: null, feasible: requiredGpa <= scaleMaximum };
}
