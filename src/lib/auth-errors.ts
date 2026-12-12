export type SignupError = { code?: string; status?: number; name?: string };
/** Return actionable, non-enumerating messages without displaying provider details. */
export function signupErrorMessage(error: SignupError): string {
  if (error.code === "email_address_not_authorized") return "Registration email is restricted to approved test addresses. The site administrator needs to configure email delivery.";
  if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit" || error.status === 429) return "Too many registration attempts. Please wait and try again later.";
  if (error.code === "signup_disabled" || error.code === "email_provider_disabled") return "Email registration is temporarily unavailable. Please contact the site administrator.";
  if (error.code === "weak_password") return "Choose a stronger password and try again.";
  if (error.code === "email_address_invalid") return "Check that your email address is valid and try again.";
  return "Unable to register right now. Please try again or contact support.";
}
/** Log only bounded provider code and numeric status; never log email or provider message. */
export function signupErrorDiagnostic(error: SignupError): { code: string; status: number | null } {
 const code = typeof error.code === "string" && /^[a-z0-9_]{1,80}$/.test(error.code) ? error.code : "unknown";
 const status = typeof error.status === "number" && Number.isInteger(error.status) && error.status >= 0 && error.status <= 599 ? error.status : null;
 return { code, status };
}
