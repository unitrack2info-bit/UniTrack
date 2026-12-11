import Link from "next/link";
import { requestPasswordReset } from "../actions";
export default async function Forgot({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
 const { message } = await searchParams; const configured = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
 return <main className="account-page"><Link className="account-brand" href="/auth">← Sign in</Link><div className="form-card"><h1>Reset your password</h1><p>Enter your email and we’ll send a reset link if the account exists.</p>{message && <p className="notice" role="status">{message}</p>}<form action={requestPasswordReset}><label>Email<input name="email" type="email" required autoComplete="email"/></label><button className="primary" disabled={!configured}>Send reset link</button></form></div></main>;
}
