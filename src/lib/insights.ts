export type TermGpa = { name: string; order: number; gpa: number | null; incomplete: boolean };
export type Insight = { id: string; title: string; evidence: string; action: string };
/** Historical trend signals only; no prediction or institutional status. */
export function historicalInsights(terms: TermGpa[]): Insight[] {
  const sorted = [...terms].sort((a, b) => a.order - b.order);
  if (sorted.length < 2 || new Set(sorted.map(term => term.order)).size !== sorted.length) return [];
  const current = sorted[sorted.length - 1], previous = sorted[sorted.length - 2];
  if (current.incomplete || previous.incomplete || current.gpa === null || previous.gpa === null) return [];
  const result: Insight[] = [];
  if (previous.gpa - current.gpa >= 0.3 - 1e-10) result.push({ id: "decline-030-v1", title: "A lower recent semester GPA", evidence: `${previous.name}: ${previous.gpa.toFixed(2)}; ${current.name}: ${current.gpa.toFixed(2)}. The decline is ${(previous.gpa - current.gpa).toFixed(2)} points.`, action: "Review the course breakdown and consider discussing your progress with an academic adviser." });
  const earlier = sorted[sorted.length - 3];
  if (earlier && !earlier.incomplete && earlier.gpa !== null && earlier.gpa > previous.gpa && previous.gpa > current.gpa) result.push({ id: "two-declines-v1", title: "Two consecutive declines", evidence: `${earlier.name}: ${earlier.gpa.toFixed(2)}; ${previous.name}: ${previous.gpa.toFixed(2)}; ${current.name}: ${current.gpa.toFixed(2)}.`, action: "Review your study plan and seek advice if you would find it helpful." });
  return result;
}
export function convertFiveToFour(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > 5) throw new RangeError("Enter a CGPA between 0 and 5.");
  return value * 4 / 5;
}
