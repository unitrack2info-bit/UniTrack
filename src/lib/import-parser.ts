export type ImportRow = { course_code: string; title: string; credits: string; grade: string; selected: boolean };
/** Conservative OCR heuristic: a course code plus optional exact credits/grade columns. */
export function extractCandidates(text: string, grades: string[]): ImportRow[] {
  const result: ImportRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.toUpperCase().match(/\b([A-Z]{2,8})\s*(\d{3,4}[A-Z]?)\b(.*)$/);
    if (!match) continue;
    const tail = match[3].trim();
    const simple = tail.match(/^(\d{1,2})\s+([A-Z0-9+\-]{1,12})$/);
    const valid = simple && Number(simple[1]) <= 20 && grades.includes(simple[2]);
    result.push({ course_code: `${match[1]} ${match[2]}`, title: "", credits: valid ? simple[1] : "", grade: valid ? simple[2] : "", selected: true });
    if (result.length === 50) break;
  }
  return result;
}
