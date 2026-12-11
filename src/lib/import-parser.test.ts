import { expect, it } from "vitest";
import { extractCandidates } from "./import-parser";
it("extracts only unambiguous columns and never invents a score", () => {
  expect(extractCandidates("MTH 101 15 B\nPHY 202 Physics 3 A\nCSC 103 0 F", ["A","B","F"])).toEqual([
    {course_code:"MTH 101",title:"",credits:"15",grade:"B",selected:true},
    {course_code:"PHY 202",title:"",credits:"",grade:"",selected:true},
    {course_code:"CSC 103",title:"",credits:"0",grade:"F",selected:true}
  ]);
});
