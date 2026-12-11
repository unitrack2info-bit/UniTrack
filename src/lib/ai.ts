/** Read only visible text from the first Gemini candidate; never surface thoughts. */
export function extractAssistantText(value: unknown): string | null {
 if (!value || typeof value !== "object" || !("candidates" in value) || !Array.isArray(value.candidates)) return null;
 const candidate = value.candidates[0];
 if (!candidate || typeof candidate !== "object" || (candidate.finishReason && candidate.finishReason !== "STOP") || !candidate.content || !Array.isArray(candidate.content.parts)) return null;
 const texts: string[] = [];
 for (const part of candidate.content.parts) if (part && typeof part === "object" && part.thought !== true && typeof part.text === "string") texts.push(part.text);
 const result = texts.join("\n").trim();
 return result ? result.slice(0, 8000) : null;
}
