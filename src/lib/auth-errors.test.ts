import { describe, expect, it } from "vitest";
import { signupErrorDiagnostic, signupErrorMessage } from "./auth-errors";
describe("signup errors", () => {
 it("explains restricted test email and rate limiting", () => {
  expect(signupErrorMessage({code:"email_address_not_authorized"})).toContain("test addresses");
  expect(signupErrorMessage({status:429})).toContain("wait");
 });
 it("never exposes unexpected error codes or messages", () => {
  expect(signupErrorMessage({code:"secret@example.com"})).not.toContain("secret");
  expect(signupErrorDiagnostic({code:"secret@example.com",status:999})).toEqual({code:"unknown",status:null});
 });
});
