import { expect, it } from "vitest";
import { proposeSessions } from "./planner";
it("respects availability, breaks and commitments, including zero-credit courses", () => {
  const hour = 3600000;
  const slots = proposeSessions(0, 5 * hour, [{ code: "A", credits: 5 }, { code: "B", credits: 0 }], [{ start: 70 * 60000, end: 130 * 60000 }]);
  expect(slots.length).toBeGreaterThan(0);
  expect(slots.every(s => s.end <= 5 * hour && !(s.start < 130 * 60000 && s.end > 70 * 60000))).toBe(true);
  expect(slots.some(s => s.title === "Study B")).toBe(true);
  expect(slots.every((s, i) => i === 0 || s.start - slots[i-1].end >= 600000)).toBe(true);
});
