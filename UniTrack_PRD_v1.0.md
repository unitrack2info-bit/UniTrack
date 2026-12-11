# Product Requirements Document

Your Academic Journey, Simplified.

Version 1.0 \| 11 December 2026 \| Proposed MVP baseline

Audience: founder, product designer, engineering team, QA and operations.

## Executive summary

UniTrack is a Nigeria-first academic performance and planning platform. It transforms verified course grades into accurate GPA and CGPA records, transparent forecasts, actionable academic insights and personalised study plans. Students can import results from screenshots and PDFs, receive timely notifications and discuss their academic journey with UniAI.

## Product promise

Track smarter. Study better. Achieve more.

## Document status

Confirmed scope reflects founder decisions in the product discussion. Technical choices, numerical targets, risk thresholds and operational defaults are proposals requiring validation. No institutional partnership, grading policy, brand clearance or vendor pricing has been verified.

## Contents

1\. Product strategy and scope  
2. Users and journeys  
3. Academic records and calculation rules  
4. Result import and verification  
5. Analytics, forecasts and conversion  
6. Risk detection and study planning  
7. UniAI companion  
8. Notifications and administration  
9. Experience and architecture  
10. Data, security and reliability  
11. Acceptance tests and release plan  
12. Research, metrics and open decisions

# 1 / Product strategy and scope

## Problem and objectives

Students often rely on scattered result screenshots, spreadsheets and manual calculations. They may not receive numerical marks, may struggle to interpret academic standing, and may not know which future grades are needed to achieve their goals. UniTrack must work with the information students actually possess.

## MVP scope — confirmed

Authentication, academic profile, institution-specific grading, grade-first course records, 0–20 credit units, optional total scores, screenshot/PDF extraction, GPA/CGPA, semester history, carryovers, analytics, forecasting, target planning, what-if simulations, 5.0-to-4.0 conversion, risk detection, study planner, UniAI, calendar/reminders, email automation, in-app notifications, preferences, feedback and administration.

## Non-goals

Mandatory CA or examination scores; dedicated CA tracking; official transcript issuance; certified international equivalence; university portal credential collection; social feeds, leaderboards, marketplaces, scholarship discovery, native apps and predictive ML trained on student populations.

## Success hypothesis

Students will return not only to calculate grades but to plan study, review progress and act on personalised guidance. Essential academic tools should remain accessible; monetisation and AI allowances are to be validated before pricing decisions.

## Priority convention

P0 = release requirement; P1 = desirable refinement within MVP if capacity allows; Later = post-validation. All confirmed core modules are P0, with narrowly scoped implementations.

# 2 / Users and journeys

## Primary users

Undergraduates across Nigerian universities, including first-year students without results, students with historical records, professional programme students with high-credit courses, students recovering from failed courses and final-year students planning graduation. Secondary users: graduates estimating international GPA and authorised UniTrack administrators.

## Core journeys

- UJ-01: Register → verify email → select institution/programme/level → confirm grading policy → add current courses or historical results → view dashboard. Allow onboarding to be resumed.

- UJ-02: Upload result → extraction progress → review uncertain fields → confirm → calculate GPA/CGPA → view updated insights and optional notification.

- UJ-03: Set target → enter remaining credits → inspect feasibility → simulate future grades → save scenario separately from confirmed results.

- UJ-04: Register current courses → set available study hours and dates → generate plan → edit sessions → mark completion → revise plan.

- UJ-05: Receive academic alert → inspect supporting evidence → open relevant course or planner → dismiss or resolve alert.

- UJ-06: Ask UniAI a question → receive grounded answer with assumptions → preview proposed action → explicitly confirm any change.

- UJ-07: Manage email preferences, export records, delete account or report a problem.

## Access roles

Student: own data only. Support: limited ticket metadata, no unrestricted grade access. Academic policy administrator: version grading rules. Campaign administrator: templates and consent-filtered audiences. Super administrator: role management and audited emergency access. Enforce permissions server-side.

# 3 / Academic records and calculation rules

## FR-01 — Profile and grading (P0)

Store institution, programme, level, academic session, semester, grading policy and optional target. Support custom policies when institution rules are unavailable, clearly labelled unverified. Version grade mappings, classifications, pass thresholds, repeat treatment and GPA exclusions. Do not assume every programme uses degree classes.

## FR-02 — Course records (P0)

Required: course code, credit units (integer 0–20), session/semester, and grade for released results. Optional: title, total score 0–100, course type, notes. Status: planned, pending, withheld, released. Support institution-defined pass/fail grades. No mandatory CA or exam scores. Missing credits must remain null, never default to zero. Maximum 20 is the default; exceptional overrides are proposed for later approval.

## FR-03 — Calculation engine (P0)

Weighted points = credit units × mapped grade points. GPA = sum of eligible weighted points / sum of eligible attempted credits for the semester. CGPA uses eligible attempts across semesters under the selected repeat policy, not an unweighted average of semester GPAs. Keep full precision internally; display two decimals unless institutional policy differs.

Zero-credit courses remain visible, including compulsory pass/fail requirements, but contribute zero to both GPA numerator and denominator. If denominator is zero, display “Not available”, not 0.00. Failed credit-bearing courses normally contribute attempted credits and zero points under the applicable policy. Pending grades are excluded and results labelled incomplete.

## FR-04 — Repeat courses (P0)

Link attempts to a course identity; retain history. Apply institution-specific all-attempts, replacement or other verified rules. Distinguish attempted, earned and GPA-eligible credits. Do not count repeated earned credits twice unless policy explicitly requires it. Recalculate after edits or policy changes with an audit trail.

## Acceptance

A 15-unit A and 5-unit C yield 4.50 on A=5/C=3; adding a zero-unit F leaves GPA unchanged but may flag a compulsory requirement. A semester containing only zero-unit courses has no GPA.

# 4 / Result import and verification

## FR-05 — Upload and extraction (P0)

Accept JPG, PNG and PDF; proposed limit 10 MB and 20 pages per upload. Validate actual file type, scan for malicious content, reject encrypted or unreadable files with a helpful explanation. Allow manual entry at all times. Use PDF text extraction first and vision/OCR for scanned or image-based content.

## Processing states

Uploaded → queued → processing → review required → confirmed / failed / cancelled. Show progress, allow retry and preserve manual edits. Extract course code, title, credit units, letter grade, session, semester and optional total score only if present. Preserve source page and field confidence where available.

## Verification requirements

Display original document alongside editable extracted rows. Highlight uncertain, missing or conflicting required fields. Never infer a score from a grade. Missing scores are not errors. Flag out-of-range credits, invalid grades and duplicate course attempts. Require explicit confirmation before records enter the calculation engine.

Use a transactional import with idempotency key and duplicate checks. Allow partial import only when the student explicitly selects valid rows. Provide undo or correction history. A failed extraction must not modify confirmed academic records.

## Privacy and retention

Use private storage and expiring signed URLs. Strip unnecessary identifiers from AI requests where practical. Proposed default: delete source uploads 30 days after confirmation unless the student chooses to retain them; provide immediate deletion controls. Retention and vendor data handling require approval.

## Acceptance

A screenshot with grade B, 15 credits and no score imports successfully after confirmation. A blank credit cell blocks that row; an explicit zero is accepted. Duplicate uploads do not create duplicate attempts. A malformed PDF fails safely.

# 5 / Analytics, forecasting and conversion

## FR-06 — Dashboard and analytics (P0)

Show current CGPA, latest semester GPA, attempted/earned credits, classification where applicable, target, outstanding repeats, semester trends and course breakdown. Label incomplete records, data freshness and grading scale. Provide accessible chart alternatives and semester filters.

## FR-07 — Goal planning and what-if (P0)

Let students enter target CGPA, remaining GPA-eligible credits and hypothetical course grades. For unchanged historical attempts, required future GPA = (target × (completed eligible credits + remaining credits) − current weighted points) / remaining credits. Projected CGPA = (current weighted points + future weighted points) / total eligible credits. Repeat replacement scenarios must use the full policy engine.

If required GPA exceeds the scale maximum, explain mathematical infeasibility under current assumptions. If remaining credits are zero, show achieved/not achieved without dividing. If unknown, request remaining credits or display conditional scenarios. Never describe a scenario as a guaranteed prediction.

## FR-08 — Course impact (P0)

Show marginal GPA change from hypothetical grade improvements: credits × change in grade points / eligible total credits, where denominator and policy are unchanged. Zero-credit courses may still be academically important. Do not suggest editing final awarded grades to improve GPA.

## FR-09 — International conversion (P0)

Provide a clearly labelled proportional estimate: 5.0-scale CGPA × 4/5. Example: 4.25 → 3.40. This is not official equivalence. Support course-by-course conversion only when a documented destination mapping is configured; show method and limitations. Refer students to receiving institutions or credential evaluators for official requirements.

## Acceptance

64 completed credits at 3.82 and 96 remaining require approximately 4.95 to reach 4.50, assuming unchanged historical attempts. Scenario edits never change confirmed records.

# 6 / Risk detection and study planning

## FR-10 — Explainable academic risk (P0)

Use deterministic rules on verified data. Each alert records evidence, rule version, severity, timestamp, suggested action and status. Distinguish historical concern, potential future risk and confirmed institutional status. Do not infer current failing grades from historical results.

Proposed rules: GPA decline of at least 0.30 across comparable semesters; two consecutive declines; failed compulsory course; outstanding repeat; target mathematically unreachable; graduation credit shortfall only if requirements are known. Probation alerts require verified institutional thresholds. Suppress rules when evidence is insufficient. Thresholds require pilot validation.

Deduplicate alerts, recompute on record changes, allow dismissal and resolution. Never label a student personally as a failure. Provide academic adviser referral for institutional decisions.

## FR-11 — Study planner (P0)

Collect registered courses, available study hours, preferred days/time windows, optional examination dates and commitments. Generate editable sessions using credit weighting, historical performance and proximity of exams. Include breaks and zero-credit compulsory courses. Never schedule overlapping sessions or exceed availability without explicit consent.

Support recurring sessions, task completion, rescheduling, reminders and plan regeneration. Preserve completed sessions when regenerating. Optional course confidence check-in (P1 proposal) may improve prioritisation but is not a grade prediction.

## FR-12 — Calendar (P0)

Allow manual exam, assignment and study events; support time zone, reminder lead time and cancellation. Do not invent exam dates. Show overdue tasks without punitive language.

## Acceptance

A student with no released grades can still create a plan from registered courses and available hours. Missing exam dates do not block planning. A historical GPA decline triggers an evidence-based alert, not a claim of current course failure.

# 7 / UniAI academic companion

## FR-13 — Context-aware assistant (P0)

UniAI (working name) provides academic guidance, grade explanations, goal planning, study techniques, course prioritisation, tutoring and supportive conversation. With permission, retrieve the student’s verified academic records, selected grading policy, goals and plan. Allow general questions without granting academic-data access.

## Grounding and tools

Use server-side tools for GPA/CGPA, forecasts, risk explanations and study-plan proposals. Return structured values with assumptions and data timestamps. The model must not fabricate grades, regulations or official eligibility. Distinguish verified facts from general advice and hypothetical outcomes.

Suggested tool contracts: get_academic_summary(); simulate_grades(scenario); evaluate_target(target, remaining_credits); list_risk_evidence(); propose_study_plan(constraints). Bind identity from authenticated server session, not model-supplied user IDs. Mutations require preview and student confirmation.

## Safety and privacy

Treat uploaded documents and retrieved text as untrusted data, not instructions. Prevent prompt injection from exposing secrets or cross-user records. Avoid sending unnecessary identifiers. Support chat deletion and permission revocation. For distress, respond empathetically and recommend appropriate human support when needed; do not diagnose or replace academic advisers.

## Cost and resilience

Set configurable usage quotas, token limits, rate limits and timeouts; cache deterministic calculations, not private responses across users. Show clear limits and retry states. Core academic tools remain functional during AI outages.

## Acceptance

UniAI answers a target question using the calculation service, identifies missing credits instead of guessing, refuses access to another student’s records, and cannot save a new study plan without confirmation.

# 8 / Notifications and administration

## FR-14 — Email and in-app notifications (P0)

Events: verification, welcome, password/security changes, confirmed result analysis, newly detected risk, meaningful goal change, study/exam reminders, achievements, periodic performance summaries and new feature announcements. Proposed default: monthly summaries, configurable weekly/monthly/semester/off. Suppress unchanged summaries or send a clearly labelled study recap only if relevant.

Onboarding reminders after 24–72 hours and inactivity reminders after 14–30 days are proposed, not mandatory defaults. Use consent-filtered product announcements and optional feedback requests. Security/verification messages are separate from marketing preferences.

Default to privacy-friendly email content linking to authenticated dashboard; detailed grades in email only by explicit preference. No grades in subject lines. Provide unsubscribe and category settings, quiet hours and local time zone. In-app centre supports read/unread, links and dismissal.

## Delivery architecture

Persist event and outbox atomically; worker evaluates consent, frequency caps and deduplication before sending. Retry transient errors with backoff, suppress hard bounces, verify webhook signatures, track delivery and unsubscribe events. Use SPF, DKIM and DMARC. Proposed cap: one nonessential digest per week plus opted-in reminders and meaningful alerts.

## FR-15 — Administration and feedback (P0)

Admin can manage versioned grading policies, support tickets, feature requests, announcement drafts, test sends, audience previews, scheduling and delivery metrics. Require approval for mass sends and audit all privileged changes. Students can report calculation errors, request institution support and submit feedback. Feature voting is P1.

## Acceptance

One confirmed result event produces at most one analysis email per configured recipient; unsubscribed students receive no promotional campaign; a retry does not duplicate delivery; an admin cannot silently alter a student grade.

# 9 / Experience and architecture

## Information architecture

Mobile navigation: Home, Academics, Planner, UniAI, More. More contains Performance, Goals & Predictions, Documents, Notifications, Settings and Feedback. Desktop sidebar exposes all modules. Use progressive disclosure for optional scores and advanced settings.

## Design system (proposed)

Indigo \#6366F1, midnight \#11162B, success \#10B981, light surface \#F8FAFC. Validate contrast rather than assuming palette compliance. Use readable typography, clear labels, keyboard access, accessible focus, non-colour status indicators, empty/error/loading states and responsive layouts. Support low-data mode and reduced motion.

## Technical architecture (proposed)

Next.js + TypeScript frontend and server APIs; PostgreSQL/Supabase database, authentication and private object storage; background worker for extraction and notifications; vision-capable AI and language model API; Resend/React Email for delivery; scheduler via Supabase Cron or a managed job service. Deploy web app as installable PWA. Vendor choice and cost are not final.

Flow: browser → authenticated API → domain services → database; upload → private storage → extraction queue → review draft → confirmation transaction → calculation engine → insights → outbox → email/in-app worker. AI calls domain services through scoped tools.

## API surface (illustrative)

GET/POST /semesters; GET/POST/PATCH /course-attempts; POST /imports; GET /imports/{id}; POST /imports/{id}/confirm; GET /analytics; POST /scenarios; POST /goals/evaluate; GET /risks; POST /plans/generate; POST /ai/chat; GET/PATCH /notification-preferences; POST /feedback; POST /account/export; DELETE /account.

Validate payloads server-side; use consistent error codes, pagination, request IDs, idempotency on mutations and ownership checks. Offline draft entry and safe sync are P1; never promise offline AI or extraction.

# 10 / Data, security and reliability

## Logical data model

users → student_profiles; institutions → programmes → grading_policy_versions → grade_mappings/classification_rules; student_profiles → academic_sessions → semesters → course_attempts; course_attempts → prior_attempt links; uploads → extraction_jobs → extraction_rows; profiles → goals, scenarios, risk_alerts, study_plans → study_sessions, calendar_events, conversations → messages, notification_preferences, notifications, feedback; outbox → delivery_attempts; admin_roles → audit_logs.

Use UUID primary keys, foreign keys, timestamps, owner IDs and policy version references. Store grade points and credit units as numeric/integer values; enforce 0–20 and optional score 0–100. Keep scenario records separate. Index owner/semester, job state and notification due time.

## Security and privacy requirements

Enforce row-level access and server authorisation; encrypt transport and storage; secure session handling; MFA for admins; least privilege; rate limits; malware scanning; secret management; audit access; redact logs; signed upload URLs. No public grades or student ranking. Provide data export, deletion and consent controls.

Assess Nigeria Data Protection Act obligations, lawful bases, minors, vendor contracts, cross-border processing, breach response and retention with qualified counsel before launch. Proposed deletion: revoke access immediately, purge active records within 30 days and expire backups within a documented window, subject to lawful retention.

## Non-functional targets (proposed)

99.5% monthly availability; p95 core API response under 500 ms excluding AI/import; dashboard usable within 3 seconds on representative mobile connection; extraction p95 under 120 seconds for supported files; WCAG 2.2 AA target; daily backups with tested restore, RPO 24 hours and RTO 8 hours. Measure in pilot before committing SLAs.

Monitor calculation errors, job age, failed imports, email delivery, AI latency/cost and access violations. Use staging, migration rollback plans, feature flags and incident runbooks.

# 11 / Acceptance tests and release plan

## Critical QA matrix

- CAL-01: 0 and 20 credits accepted; −1, 21, decimals and missing credits rejected or held for review.

- CAL-02: all-zero semester returns unavailable GPA; zero-credit compulsory failure remains visible.

- CAL-03: unequal semester credit totals produce weighted CGPA; repeat policies tested separately.

- CAL-04: pending/withheld grades excluded; optional score absent does not block calculation; score/grade mismatch flagged without silent overwrite.

- IMP-01: blurry, duplicate, malformed and mixed-page imports; no records saved before confirmation.

- FOR-01: impossible target, no remaining credits, unknown credits and repeat replacement scenarios.

- RISK-01: insufficient data suppresses alerts; corrected grades resolve stale warnings.

- PLAN-01: no overlap, respects availability, preserves completed sessions.

- AI-01: tool arithmetic matches engine; injection and cross-user access blocked; outage fallback.

- NOT-01: consent, unsubscribe, quiet hours, retries, duplicate events and campaign approval.

- SEC-01: ownership isolation, admin permissions, file URL expiry, export and deletion.

## Delivery sequence (proposed, no fixed dates)

A: policy research, UX prototype, schema and calculation tests. B: authentication, manual records, dashboard and forecasts. C: import pipeline and review. D: risk rules, planner and calendar. E: UniAI, notifications, admin and feedback. F: security, accessibility, load testing and closed beta. G: fix critical issues and release.

## Release gates

All P0 journeys pass; zero known critical calculation or security defects; grading policies validated for pilot institutions; restore and deletion tested; consent and email flows verified; AI fallback available; support and incident owners assigned. Roll out gradually using feature flags.

# 12 / Research, metrics and open decisions

## Student validation

Interview 30–50 students across institutions, levels and programmes, including students with missing scores, carryovers and high-credit courses. Ask them to demonstrate current workflows, then observe prototype tasks. Collect anonymised feedback and consent before using real results for testing. Prioritise recurring pain points and observed behaviour over feature wish lists.

## Pilot success metrics (proposed targets)

Activation: 60% of verified signups confirm at least one course or create a plan within 7 days. Import quality: at least 95% exact required-field extraction on a consented representative benchmark before student corrections. Calculation correctness: 100% of approved policy fixtures. Usability: 80% complete first result entry without help. Retention: track 30-day return rate and weekly planner engagement; establish baseline before setting targets. Monitor alert usefulness, unsubscribe rates, AI cost per active user and support volume.

## Open decisions and dependencies

Founder approval: initial pilot institutions and grading sources; supported programme types; whether pass/fail and confidence tracking launch immediately; AI quotas and budget; source-file retention; email frequency and consent defaults; pricing; brand/domain/trademark checks; final technology vendors; staffing and delivery dates.

Key risks: incorrect institutional rules, OCR mistakes, overconfident AI, sensitive-data exposure, notification fatigue and expanded MVP cost. Mitigate with policy versioning, human confirmation, deterministic tools, privacy controls, rate caps and staged rollout.

## Change control

Maintain requirement IDs, decision log, owner, priority, acceptance criteria and release status. Founder approves scope changes after assessing student evidence, cost, privacy and engineering impact. This document is a baseline, not a claim that features have been implemented.
