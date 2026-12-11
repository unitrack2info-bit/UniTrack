"use client";
import { useState } from "react";
import { proposeSessions, type PlanCourse, type Slot } from "@/lib/planner";
import { addEvent } from "./actions";
type Event = { starts_at: string; ends_at: string; status: string };
export function Proposal({ courses, events }: { courses: PlanCourse[]; events: Event[] }) {
  const [start, setStart] = useState(""), [hours, setHours] = useState("3"), [slots, setSlots] = useState<Slot[]>([]), [message, setMessage] = useState("");
  function generate() {
    const date = new Date(`${start}:00Z`), length = Number(hours);
    if (!start || !Number.isFinite(date.getTime()) || !Number.isInteger(length) || length < 1 || length > 12) { setMessage("Enter a valid UTC start and 1–12 available hours."); setSlots([]); return; }
    const result = proposeSessions(date.getTime(), date.getTime() + length * 3600000, courses, events.filter(e => e.status !== "cancelled").map(e => ({ start: Date.parse(e.starts_at), end: Date.parse(e.ends_at) })));
    setSlots(result); setMessage(result.length ? "Preview only. Add each session you want to keep." : "No sessions fit. Add planned or pending courses, or choose another window.");
  }
  const utcInput = (n: number) => new Date(n).toISOString().slice(0, 16);
  return <section className="form-card"><p className="eyebrow">STUDY PLANNER</p><h2>Plan a study window</h2><p>Generate a preview for planned and pending courses using credit weighting. Each session is one hour with a ten-minute break. Times are UTC; saved events are checked for overlaps.</p><div className="field-grid"><label>Available from (UTC)<input type="datetime-local" value={start} onChange={e => setStart(e.target.value)}/></label><label>Available hours<input type="number" min="1" max="12" step="1" value={hours} onChange={e => setHours(e.target.value)}/></label><button className="secondary" type="button" onClick={generate}>Generate preview</button></div>{message && <p role="status">{message}</p>}{slots.map(slot => <div className="proposed-slot" key={slot.start}><div><strong>{slot.title}</strong><p>{utcInput(slot.start).replace("T", " ")}–{utcInput(slot.end).replace("T", " ")} UTC</p></div><form action={addEvent}><input type="hidden" name="title" value={slot.title}/><input type="hidden" name="kind" value="study"/><input type="hidden" name="start" value={utcInput(slot.start)}/><input type="hidden" name="end" value={utcInput(slot.end)}/><button className="secondary">Add session</button></form></div>)}<p className="form-hint">This preview does not use exam dates or historical performance yet. Adding one session refreshes the page; regenerate the preview to add more. Completed sessions are never changed by generation.</p></section>;
}
