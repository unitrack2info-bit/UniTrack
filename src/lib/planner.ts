export type Slot = { start: number; end: number; title: string };
export type PlanCourse = { code: string; credits: number };
/** Produces one-hour sessions with ten-minute breaks inside one availability window. Times are epoch milliseconds. */
export function proposeSessions(start: number, end: number, courses: PlanCourse[], busy: { start: number; end: number }[]): Slot[] {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > 12 * 3600000 || courses.length > 50 || busy.some(x => !Number.isFinite(x.start) || !Number.isFinite(x.end) || x.end <= x.start)) throw new RangeError("Invalid availability");
  if (!courses.length || courses.some(c => !c.code.trim() || !Number.isInteger(c.credits) || c.credits < 0 || c.credits > 20)) return [];
  const weights = courses.map(c => Math.max(1, c.credits));
  const assigned = courses.map(() => 0);
  const sessions: Slot[] = [];
  const hour = 3600000, breakTime = 600000;
  for (let cursor = start; cursor + hour <= end; cursor += hour + breakTime) {
    const finish = cursor + hour;
    if (busy.some(event => cursor < event.end && finish > event.start)) continue;
    let chosen = 0;
    for (let i = 1; i < courses.length; i++) if (assigned[i] / weights[i] < assigned[chosen] / weights[chosen]) chosen = i;
    sessions.push({ start: cursor, end: finish, title: `Study ${courses[chosen].code}` });
    assigned[chosen]++;
  }
  return sessions;
}
