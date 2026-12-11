"use client";
import { useState } from "react";
import { convertFiveToFour } from "@/lib/insights";
export function Conversion({ initial }: { initial: number | null }) {
  const [value, setValue] = useState(initial === null ? "" : initial.toFixed(2));
  const number = Number(value);
  const valid = value !== "" && Number.isFinite(number) && number >= 0 && number <= 5;
  return <section className="form-card"><p className="eyebrow">INTERNATIONAL ESTIMATE</p><h2>5.0 to 4.0 conversion</h2><p>A proportional estimate only. This is not an official equivalence; check with the receiving institution or a credential evaluator.</p><label>CGPA on a 5.0 scale<input type="number" min="0" max="5" step="any" value={value} onChange={e => setValue(e.target.value)}/></label><p><strong>Estimated 4.0 value: {valid ? convertFiveToFour(number).toFixed(2) : "Not available"}</strong></p><p className="form-hint">Method: CGPA × 4 ÷ 5. Different institutions may use different methods.</p></section>;
}
