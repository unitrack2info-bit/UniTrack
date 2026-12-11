"use client";
import { useState } from "react";
import { calculateGpa } from "@/lib/academic";
type Row = { credits: string; grade: string };
export function PolicyCalculator({ mappings, maximum }: { mappings: Record<string, number>; maximum: number }) {
  const [rows, setRows] = useState<Row[]>([{ credits: "", grade: "" }]);
  const invalid = rows.some(r => r.credits !== "" && (!Number.isInteger(Number(r.credits)) || Number(r.credits) < 0 || Number(r.credits) > 20));
  const summary = invalid ? null : calculateGpa(rows.map(r => ({ credits: r.credits === "" ? null : Number(r.credits), gradePoints: r.grade === "" ? null : mappings[r.grade], status: "released" })));
  function change(index: number, field: keyof Row, value: string) { setRows(rows.map((row, i) => i === index ? { ...row, [field]: value } : row)); }
  return <section className="form-card policy-calculator"><h2>Calculate with your policy</h2><p>Estimate a single semester using your selected mappings. Entries are temporary and are not saved as results. Repeat, pass/fail and classification rules are not applied.</p>{rows.map((row, i) => <div className="policy-row" key={i}><label>Credits for course {i + 1}<input type="number" min="0" max="20" step="1" value={row.credits} onChange={e => change(i, "credits", e.target.value)} /></label><label>Grade<select value={row.grade} onChange={e => change(i, "grade", e.target.value)}><option value="">Select</option>{Object.keys(mappings).map(grade => <option key={grade}>{grade}</option>)}</select></label><button className="remove" type="button" onClick={() => setRows(rows.filter((_, index) => index !== i))} aria-label={`Remove course ${i + 1}`}>×</button></div>)}<button className="add" onClick={() => setRows([...rows, { credits: "", grade: "" }])}>＋ Add course</button>{invalid ? <p className="error" role="alert">Credits must be whole numbers from 0 to 20.</p> : <p><strong>Estimated GPA: {summary?.gpa == null ? "Not available" : `${summary.gpa.toFixed(2)} / ${Number(maximum).toFixed(2)}`}</strong>{summary?.incomplete && " · Incomplete rows excluded"}</p>}</section>;
}
