# UniTrack

UniTrack is an academic planning app based on [the PRD](UniTrack_PRD_v1.0.md), built with Next.js, TypeScript and Supabase.

For a step-by-step manual walkthrough, see [Supabase and Vercel setup](SUPABASE_VERCEL_SETUP.md).

## Local setup

1. Install Node.js 20.9 or newer and run `npm install`.
2. Create a Supabase project. Apply every SQL file in `supabase/migrations` in filename order with the Supabase SQL editor or the Supabase CLI against the intended project. The migration is designed for a new database and is not automatically applied by this app.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` to the project URL and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to its publishable/anon key. Never use a service-role key here.
4. In Supabase Auth, enable email/password sign-in and **Confirm email**. Set the Auth Site URL to `http://localhost:3000` for local development (and the actual HTTPS app origin in production). In the Confirm signup email template replace the confirmation link with `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`. Configure a suitable email provider and production Site URL before deployment. See [Supabase's Next.js user-management guide](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs).
5. Run `npm run dev`, open http://localhost:3000 and use Your account to register. Confirm the email before signing in. Set the institution and create/select a policy on the account page; the institution text must match the policy's institution. The policy-backed calculator then appears below the profile. Open **View semesters and course records** to add academic history.

Run `npm test`, `npm run typecheck`, and `npm run build` to verify changes. Supabase authentication and database integration additionally require a configured project and an end-to-end test against it.

## Vercel deployment

1. Import the repository into Vercel as a Next.js project. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the project environment variables for each intended environment; redeploy after changes. Use a separate Supabase project for previews/staging when possible. Never put a service-role key in a `NEXT_PUBLIC_` variable.
2. Apply all migrations in order to the chosen Supabase project, once per project. Vercel builds do not apply migrations. If earlier migrations are already applied, apply only migrations not yet applied.
3. In Supabase Auth configure the production Site URL and the signup confirmation template described above, enable email confirmation and set up an appropriate SMTP provider. Review the redirect URL allow-list for each deployed environment. Test sign-up, confirmation, sign-in, profile creation and records access on the deployed domain.

## Current scope

- Email/password registration, email confirmation, password recovery, sign-in, sign-out and server-verified access to the account page. Sessions use Supabase SSR cookies and middleware refresh.
- A private student profile containing institution, programme, level and selected policy. PostgreSQL row-level security limits access to its owner.
- A read-only catalog for verified policies and private, unverified student-created policy versions, with database-side validation and no student permission to edit or verify policies. Each custom policy is immutable: create another to change mappings. The database checks policy ownership and institution matching when a profile is saved.
- UniAI for independent questions, with optional aggregate academic context, server-side quota and no mutation tools. Optional Gemini API configuration is required.
- In-app notifications for confirmed imports and changed goals, plus an opt-in email outbox and protected Resend worker requiring separate configuration.
- UTC calendar events with overlap protection, and a preview-only credit-weighted study planner. Events can be completed, cancelled or restored.
- Historical GPA decline insights, a proportional 5.0-to-4.0 estimate, feedback submission and an authenticated JSON data export.
- Goals with optional remaining credits, required future GPA and feasibility, plus saved hypothetical scenarios stored separately from confirmed course records. Forecasts use released records and the currently selected policy; unsupported repeats and unmapped grades block forecasts.
- Browser-side PDF text extraction and image/scanned-PDF OCR, editable row review, and transactional confirmation of selected rows. OCR/PDF worker assets and language data load from third-party CDNs; files remain in the browser. The server-side private upload, malware scanning and retention pipeline is not implemented.
- Student-owned semesters and course attempts with create/edit/delete for courses and create/edit for semesters. GPA and CGPA are weighted from released attempts using the currently selected policy. Missing mappings and pending results are marked incomplete; repeated released course codes use an explicitly selected all-attempts or latest-attempt rule; an unspecified rule or ambiguous semester order blocks CGPA. A temporary calculator and the original public example calculator remain available.

The catalog starts empty: no institution's grading rules have been verified. A privileged operator must research and approve policy data before adding verified policies to the database. There is no admin interface or audit workflow yet; do not treat database insertion as a production policy-management process. A policy currently captures grade-point mappings and scale maximum only: pass/fail exclusions, classifications, policy effective dates, earned credits and an audited historical policy-change workflow are not implemented. Changing the selected policy recalculates all displayed records with that policy. Repeat detection compares normalized course codes and may miss equivalent codes written differently; verify repeated courses manually. Latest-attempt replacement requires a distinct chronological order for repeated semesters; custom policies are unverified. Repeat replacement scenarios for future courses are not modeled. The calculator is an estimate, not an official CGPA engine.

Account deletion, rate limits beyond Supabase defaults, administrative MFA and audit, and the remaining PRD features are not yet implemented. UniAI has no saved conversations or multi-turn context; email delivery requires external configuration and lacks production bounce handling, quiet hours, digest caps and delivery monitoring. The calendar does not yet support time-zone selection, reminders, recurring events or event editing. The planner preview does not yet account for exam proximity or historical performance. Insights are recalculated on page load; persisted alerts, dismissal and resolution are not implemented. Feedback has no support dashboard. Export includes only data currently stored by this app. Before handling real student data, validate policy provenance, access isolation, recovery/deletion, retention, and production security; test the migration, email and login flows against a configured Supabase environment.
