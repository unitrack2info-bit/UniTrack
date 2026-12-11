import { evaluateTarget } from "./academic";
export type FutureCourse = { credits: number; grade: string };
export function forecast(weightedPoints: number, completedCredits: number, courses: FutureCourse[], mappings: Record<string, number>, maximum: number) {
  if (!Number.isFinite(weightedPoints) || !Number.isInteger(completedCredits) || completedCredits < 0 || weightedPoints < 0 || !Number.isFinite(maximum) || maximum <= 0 || weightedPoints > completedCredits * maximum || courses.length > 50) throw new RangeError("Invalid forecast inputs");
  let futureCredits = 0, futurePoints = 0;
  for (const course of courses) {
    const points = mappings[course.grade];
    if (!Number.isInteger(course.credits) || course.credits < 0 || course.credits > 20 || !Object.hasOwn(mappings, course.grade) || typeof points !== "number" || !Number.isFinite(points) || points < 0 || points > maximum) throw new RangeError("Invalid hypothetical course");
    futureCredits += course.credits;
    futurePoints += course.credits * points;
  }
  const denominator = completedCredits + futureCredits;
  return { futureCredits, futurePoints, projectedGpa: denominator === 0 ? null : (weightedPoints + futurePoints) / denominator };
}
export { evaluateTarget };
