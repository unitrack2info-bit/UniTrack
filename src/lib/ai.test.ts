import { expect, it } from "vitest";
import { extractAssistantText } from "./ai";
it("reads visible Gemini output and handles safety blocks and malformed responses", () => {
 expect(extractAssistantText({ candidates: [{ finishReason: "STOP", content: { parts: [{ thought: true, text: "private" }, { text: "Hello" }] } }] })).toBe("Hello");
 expect(extractAssistantText({ candidates: [{ finishReason: "SAFETY", content: { parts: [{ text: "blocked" }] } }] })).toBeNull();
 expect(extractAssistantText({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "partial" }] } }] })).toBeNull();
 expect(extractAssistantText({ promptFeedback: { blockReason: "SAFETY" } })).toBeNull();
 expect(extractAssistantText(null)).toBeNull();
});
