# Connect UniTrack to Supabase and Vercel

The integration code is already in this project. You can do the setup yourself; you do not need to share access tokens or passwords in chat. Use a new test Supabase project first, with test data. This guide assumes you have permission to create projects in Supabase and Vercel and can upload this code to a Git repository.

## 1. Create and configure Supabase

1. Create a project at [Supabase](https://supabase.com/dashboard). Save its database password somewhere secure; the app setup below does not require putting it in Vercel or sharing it in chat.
2. Open the project's **Connect** dialog. Copy the **Project URL** and **Publishable key** (a legacy `anon` key also works). Keep this tab available for step 3. Do not use the secret or `service_role` key in any `NEXT_PUBLIC_` variable; those keys bypass database access controls.
3. In the Supabase **SQL Editor**, open a new query. Copy the entire contents of [the foundation migration](supabase/migrations/202612110001_foundation.sql), paste it, and run it. Then start a new query and run [the academic records migration](supabase/migrations/202612110002_academic_records.sql). Then run [the goals migration](supabase/migrations/202612110003_goals.sql), [the calendar migration](supabase/migrations/202612110004_calendar.sql), [the feedback migration](supabase/migrations/202612110005_feedback.sql), [the repeat-policy migration](supabase/migrations/202612110006_repeat_policies.sql), [the result-import migration](supabase/migrations/202612110007_result_import.sql), and [the UniAI and notifications migration](supabase/migrations/202612110008_ai_notifications.sql), each in a new query. Run all eight in order, once on each new project. Stop and inspect any error before continuing. If earlier migrations are already applied, run only the migration files not yet applied. Running SQL manually does not record it in the Supabase CLI migration history; do not later reapply the same migrations with the CLI without reconciling that history.
4. In **Authentication**, enable email/password sign-in and require email confirmation. Under **Email Templates → Confirm signup**, replace the template body with the contents of [confirm-signup.html](supabase/email/confirm-signup.html). Its confirmation link targets this app's `/auth/confirm` endpoint. In **Reset password**, use [reset-password.html](supabase/email/reset-password.html) so password recovery also returns to the app.
5. In **Authentication → URL Configuration**, set the Site URL to your app's origin. For a local-only test use `http://localhost:3000`; after deployment set it to your production HTTPS URL. Add the appropriate local and deployed URLs to the redirect allow-list where needed. The supplied email template uses **Site URL** directly, so a shared project sends confirmation links to that one site even when registration starts on a different preview/local URL. Use a separate Supabase project for local or preview testing when you need separate confirmation links.
6. Supabase's default email sender is intended for limited testing and restricts recipients and sending rates. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before inviting real users.

## 2. Run locally (optional)

In PowerShell from the project folder:

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` and replace the example values with the Supabase Project URL and publishable/anon key from step 1. The variable names must remain exactly as shown:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

The placeholders are examples, not working credentials. `.env.local` is ignored by Git; do not commit your real environment file. Then run:

```powershell
npm install
npm run dev
```

Visit `http://localhost:3000`. Local registration emails will return there only when the project's Supabase Site URL is set to that address.

## 3. Deploy on Vercel

1. Put this project in a Git repository accessible to your Vercel account. If you have not created a repository yet, create a private one and upload the project files; do not upload `.env.local` or `node_modules`. This workspace may not yet be a Git repository.
2. In Vercel, choose **Add New → Project**, import the repository and select the project root. Vercel should detect Next.js. You can add environment variables before the initial deployment or in the project settings afterward.
3. Add these two variables under **Project → Settings → Environment Variables** (or during import), using your actual Supabase values:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL, e.g. `https://YOUR_PROJECT_REF.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key or legacy anon key |

   Select the intended environment, such as **Production**. Prefer a separate Supabase project for preview deployments so test data is isolated. Save the variables and redeploy if a deployment already exists; Vercel applies changes to new deployments only.
4. Copy the resulting HTTPS site URL. Set that origin as the Supabase Auth **Site URL** for the matching Supabase project, then check its redirect allow-list. If you later add a custom domain, update the Site URL accordingly.
5. Verify the deployment using a test account: register, open the confirmation email, sign in, enter an institution, create a custom unverified policy, select it in the profile, then add a semester and a released course. Confirm the grade and GPA appear. A newly created project has no verified institution policies preloaded.

## 4. Optional: UniAI

In [Google AI Studio](https://aistudio.google.com/app/apikey), create a Gemini API key. In Vercel **Settings → Environment Variables**, add `GEMINI_API_KEY` for the intended environments. Optionally set `GEMINI_MODEL` to an available Gemini generateContent model; the default is `gemini-3.5-flash-lite`. Redeploy after changing Vercel variables. For local development, put these values in the ignored `.env.local` file and restart the server. Never add `NEXT_PUBLIC_` to the key or share it in chat.

The app enforces 20 requests per user per UTC day and caps each request at 1,024 output tokens; provider charges and availability depend on your model and plan. Users can ask general questions without sharing saved records, and must opt in per question to send the calculated academic summary and saved goal. Questions and any opted-in aggregate data are sent to Google's Gemini API. Review the applicable [Gemini API terms](https://ai.google.dev/gemini-api/terms), data use, retention and your plan before using real student data. The app does not persist chat history. There are no mutation tools.

## 5. Optional: notification email

In-app notifications work after migration 8, independently of email. To enable opted-in result/goal emails:

1. Create a Resend account, verify your sending domain and configure the provider's DNS records. Set up SPF, DKIM and DMARC for the domain as appropriate. Use test users and verify delivery before inviting students.
2. In Vercel add these **server-only** environment variables: `RESEND_API_KEY` (Resend API key), `NOTIFICATION_FROM` (verified sender, e.g. `UniTrack <updates@example.com>`), `APP_URL` (your production HTTPS origin), `SUPABASE_SERVICE_ROLE_KEY` (the matching Supabase project's service-role/secret key), and a long random `CRON_SECRET`. Never use `NEXT_PUBLIC_` for these secrets and never share them in chat. The service-role key bypasses RLS and is used only by the protected worker; use a separate test project while validating.
3. Schedule `/api/cron/notification-email` using Vercel Cron. [vercel.cron.example.json](vercel.cron.example.json) contains a daily example: copy it to `vercel.json` before deployment if that schedule fits your plan. Vercel supplies `Authorization: Bearer <CRON_SECRET>` when configured. Deploy or redeploy after setting variables and the schedule. Vercel's plan limits and cron timing apply.
4. In UniTrack **Notifications**, explicitly opt in before producing a new confirmed import or goal change. Previously created events are not retroactively emailed. The worker rechecks the preference and confirmed email before sending. Message subjects and bodies contain no grades.

The worker processes up to three jobs per invocation. Failed requests are retried with backoff only if the scheduler invokes it again before the 23-hour expiry; jobs that expire are not sent. The example daily schedule can therefore expire failed or backlogged jobs; use a more frequent scheduler if your plan supports it. Provider acceptance is not confirmation of delivery. Provider requests use an idempotency key, but this integration has not been end-to-end tested and does not yet provide webhook verification, bounce suppression, quiet hours, digest caps, reminders, marketing campaigns, or full delivery monitoring. Do not treat it as production-ready without testing consent, concurrency, retries and provider delivery.

## Troubleshooting

- **Account services are not configured:** Check both variable names and values in the correct Vercel environment, then redeploy. For local development restart `npm run dev` after editing `.env.local`.
- **Records unavailable:** Check that all eight migrations completed in the correct Supabase project and that your Vercel variables point to that project. SQL Editor errors should be resolved before trying again.
- **No confirmation email:** Check the Auth email settings, spam folder and SMTP limits. The default Supabase sender is restricted to authorized team addresses and has low rate limits.
- **Confirmation opens the wrong domain:** Check Supabase Auth Site URL and ensure the confirmation email uses the supplied template. A production Site URL sends links to production even when sign-up starts elsewhere.
- **Policy cannot be saved:** The institution in the profile must match the institution entered when creating the policy, ignoring case and surrounding whitespace.

The integrations still need end-to-end verification in your configured projects. Repeat handling, pass/fail exclusions and several other PRD features are not implemented; see the [README](README.md) before using real student data.

References: [Supabase Next.js guide](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs), [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables).
