import { describe, it, expect } from "vitest";
import { historicalInsights, convertFiveToFour } from "./insights";
describe("historical insights", () => {
  it("uses comparable, complete semesters and explains decline", () => {
    const terms = [{name:"First",order:1,gpa:4.4,incomplete:false},{name:"Second",order:2,gpa:4.0,incomplete:false},{name:"Third",order:3,gpa:3.6,incomplete:false}];
    expect(historicalInsights(terms).map(x => x.id)).toEqual(["decline-030-v1", "two-declines-v1"]);
    expect(historicalInsights([{...terms[0],incomplete:true},terms[1]])).toEqual([]);
    expect(historicalInsights([terms[0],{...terms[1],order:1}])).toEqual([]);
  });
  it("converts proportionally with bounds", () => { expect(convertFiveToFour(4.25)).toBe(3.4); expect(() => convertFiveToFour(5.1)).toThrow(); });
});
