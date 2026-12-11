"use client";
import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import type { Semester } from "@/lib/records";
import { extractCandidates, type ImportRow } from "@/lib/import-parser";
import { confirmImport } from "./actions";
const blank = (): ImportRow => ({ course_code: "", title: "", credits: "", grade: "", selected: true });
export function ImportReview({ semesters, grades, policyLabel }: { semesters: Semester[]; grades: string[]; policyLabel: string }) {
 const [state, action, pending] = useActionState(confirmImport, { message: "", complete: false });
 const [key, setKey] = useState(""), [rows, setRows] = useState<ImportRow[]>([]), [semester, setSemester] = useState(""), [source, setSource] = useState<{ url: string; type: string } | null>(null), [text, setText] = useState(""), [status, setStatus] = useState(""), [working, setWorking] = useState(false);
 useEffect(() => { setKey(crypto.randomUUID()); }, []);
 useEffect(() => () => { if (source) URL.revokeObjectURL(source.url); }, [source]);
 function update(index: number, field: keyof ImportRow, value: string | boolean) { setRows(rows.map((row, i) => i === index ? { ...row, [field]: value } : row)); }
 async function extract(file: File) {
   if (file.size > 10 * 1024 * 1024 || !file.size) { setStatus("The file must be non-empty and no larger than 10 MB."); return; }
   setWorking(true); setStatus("Checking file and extracting text…");
   let worker: Awaited<ReturnType<typeof import("tesseract.js").createWorker>> | null = null;
   try {
     const bytes = new Uint8Array(await file.arrayBuffer());
     const pdf = bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70 && bytes[4] === 45;
     const png = [137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v);
     const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
     if (!pdf && !png && !jpeg) throw new Error("Choose a valid PDF, PNG or JPG file.");
     let extracted = "";
     if (pdf) {
       const pdfjs = await import("pdfjs-dist");
       pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
       const doc = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
       try {
         if (doc.numPages > 20) throw new Error("PDFs may contain at most 20 pages.");
         for (let n = 1; n <= doc.numPages; n++) {
           setStatus(`Reading page ${n} of ${doc.numPages}…`);
           const page = await doc.getPage(n); const content = await page.getTextContent();
           let pageText = "";
           for (const item of content.items) if ("str" in item) pageText += item.str + (item.hasEOL ? "\n" : " ");
           if (!/[A-Z]{2,8}\s*\d{3,4}/i.test(pageText)) {
             if (!worker) { setStatus("Loading OCR for scanned pages; this may take a moment…"); worker = await (await import("tesseract.js")).createWorker("eng"); }
             const base = page.getViewport({ scale: 1 }); const scale = Math.min(2, 1800 / base.width, 2400 / base.height);
             const viewport = page.getViewport({ scale }); const canvas = document.createElement("canvas"); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
             const context = canvas.getContext("2d"); if (!context) throw new Error("Could not render the PDF page.");
             await page.render({ canvasContext: context, viewport }).promise;
             pageText += `\n${(await worker.recognize(canvas)).data.text}`;
             canvas.width = 0; canvas.height = 0;
           }
           extracted += `${pageText}\n`; page.cleanup();
         }
       } finally { await doc.destroy(); }
     } else {
       const bitmap = await createImageBitmap(file); const pixels = bitmap.width * bitmap.height; bitmap.close();
       if (pixels > 16000000) throw new Error("Image dimensions are too large; use an image under 16 megapixels.");
       setStatus("Loading OCR and reading the image…"); worker = await (await import("tesseract.js")).createWorker("eng"); extracted = (await worker.recognize(file)).data.text;
     }
     const candidates = extractCandidates(extracted, grades);
     setRows(candidates.length ? candidates : [blank()]); setText(extracted); setSource({ url: URL.createObjectURL(file), type: pdf ? "pdf" : "image" });
     setStatus(candidates.length ? `${candidates.length} possible course rows found. Every field needs your review.` : "No course rows were confidently located. Add or edit rows manually.");
   } catch (error) { setStatus(error instanceof Error ? `Extraction failed: ${error.message}` : "Extraction failed. You can still enter rows manually."); }
   finally { if (worker) await worker.terminate(); setWorking(false); }
 }
 const selected = rows.filter(row => row.selected).map(({ course_code, title, credits, grade }) => ({ course_code: course_code.trim(), title: title.trim(), credits: credits.trim(), grade }));
 const valid = selected.length > 0 && selected.every(row => row.course_code && row.course_code.length <= 40 && row.title.length <= 160 && /^(0|[1-9][0-9]?)$/.test(row.credits) && Number(row.credits) <= 20 && grades.includes(row.grade));
 return <><p className="notice">Files are processed in your browser and are not uploaded or retained. OCR and PDF processing code and language files are downloaded from third-party CDNs. Extraction may be inaccurate; verify each selected field. Scores are never inferred. This is not the PRD’s server-side scanned upload pipeline.</p><section className="form-card"><h2>Choose a result</h2><p>JPG, PNG or PDF, up to 10 MB and 20 PDF pages. Encrypted or unreadable PDFs cannot be processed. You can add rows manually.</p><label>Result file<input type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" disabled={working || state.complete} onChange={e => { const file = e.target.files?.[0]; if (file) void extract(file); e.target.value = ""; }}/></label>{status && <p role="status">{status}</p>}<p>Grading policy: {policyLabel}</p>{source && (source.type === "pdf" ? <iframe className="import-preview" src={source.url} title="Original PDF result"/> : <img className="import-preview" src={source.url} alt="Original result for review"/>)}{text && <details><summary>Show extracted text</summary><pre className="extracted-text">{text}</pre></details>}</section><section className="form-card import-review"><h2>Review extracted rows</h2><p>Select the rows to import. Enter credits explicitly, including zero; a missing score is fine. All selected rows are saved together or none are saved.</p>{semesters.length === 0 && <p className="notice">First <Link href="/academics">add a semester</Link> to your academic records.</p>}<form action={action}><label>Destination semester<select required value={semester} onChange={e => setSemester(e.target.value)}><option value="">Select semester</option>{semesters.map(s => <option key={s.id} value={s.id}>{s.academic_session} · {s.name}</option>)}</select></label>{rows.map((row, i) => <div className="import-row" key={i}><label><input type="checkbox" checked={row.selected} onChange={e => update(i, "selected", e.target.checked)}/> Include row {i+1}</label><div className="field-grid"><label>Course code<input maxLength={40} value={row.course_code} onChange={e => update(i, "course_code", e.target.value)}/></label><label>Title <span>optional</span><input maxLength={160} value={row.title} onChange={e => update(i, "title", e.target.value)}/></label><label>Credit units<input type="number" min="0" max="20" step="1" value={row.credits} onChange={e => update(i, "credits", e.target.value)}/></label><label>Grade<select value={row.grade} onChange={e => update(i, "grade", e.target.value)}><option value="">Select</option>{grades.map(g => <option key={g}>{g}</option>)}</select></label></div><button type="button" className="danger" onClick={() => setRows(rows.filter((_, n) => n !== i))}>Remove row</button></div>)}<button type="button" className="add" disabled={rows.length >= 50 || state.complete} onClick={() => setRows([...rows, blank()])}>＋ Add row</button><input type="hidden" name="semester" value={semester}/><input type="hidden" name="key" value={key}/><input type="hidden" name="rows" value={JSON.stringify(selected)}/>{state.message && <p className="notice" role="status">{state.message}</p>}<button className="primary" disabled={!key || !semester || !valid || working || pending || state.complete}>{pending ? "Confirming…" : "Confirm selected results"}</button>{state.complete && <p><Link href="/academics">View academic records →</Link></p>}</form></section></>;
}
