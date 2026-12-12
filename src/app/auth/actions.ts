"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signupErrorDiagnostic, signupErrorMessage } from "@/lib/auth-errors";

const loginError = "/auth?message=Unable%20to%20sign%20in.%20Check%20your%20details%20and%20email%20verification.";
export async function signIn(form: FormData) {
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  if (!email || !password) redirect(loginError);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(loginError);
  redirect("/account");
}
export async function signUp(form: FormData) {
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  if (!email || password.length < 8) redirect("/auth?message=Enter%20an%20email%20and%20a%20password%20of%20at%20least%208%20characters.");
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({ email, password });
  if (error) {
    console.error("signup_failed", signupErrorDiagnostic(error));
    redirect(`/auth?message=${encodeURIComponent(signupErrorMessage(error))}`);
  }
  redirect("/auth?message=If%20registration%20is%20available%2C%20check%20your%20email%20for%20a%20confirmation%20link.");
}
export async function signOut() { const supabase = await createClient(); await supabase.auth.signOut(); redirect("/"); }

export async function requestPasswordReset(form: FormData) {
  const email = String(form.get("email") || "").trim();
  if (!email) redirect("/auth/forgot?message=Enter%20your%20email%20address.");
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email);
  redirect("/auth/forgot?message=If%20the%20address%20is%20registered%2C%20check%20your%20email%20for%20a%20reset%20link.");
}
export async function updatePassword(form: FormData) {
  const password = String(form.get("password") || ""), confirm = String(form.get("confirm") || "");
  if (password.length < 8 || password !== confirm) redirect("/auth/reset?message=Passwords%20must%20match%20and%20have%20at%20least%208%20characters.");
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?message=Your%20reset%20session%20has%20expired.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/auth/reset?message=Could%20not%20update%20the%20password.%20Try%20again.");
  redirect("/account?message=Password%20updated.");
}
