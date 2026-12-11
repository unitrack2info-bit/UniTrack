import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (token && (type === "email" || type === "recovery")) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: token, type });
    if (!error) return NextResponse.redirect(new URL(type === "recovery" ? "/auth/reset" : "/account", request.url));
  }
  return NextResponse.redirect(new URL("/auth?message=Confirmation%20link%20is%20invalid%20or%20expired.", request.url));
}
