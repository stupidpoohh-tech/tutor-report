# Tutor report

Cloudflare Pages + Pages Functions + D1. No Supabase, no external runtime dependencies. Two routes: / (viewer) and /admin (administrator). Default exam types: listening 17, reading 13, grammar 10. One row per date; one result per exam type per date. All statistics use question-weighted accuracy. The repository contains no real scores or credentials.

## Cloudflare dashboard setup (required before sharing)
1. Workers & Pages → D1 → Create database (e.g. tutor-report). Open its Console and execute schema.sql once. The schema is idempotent; initial types are inserted using stable IDs.
2. In the existing Pages project connected to this repository, set the production branch to main, framework preset None, build command npm run build, output directory dist, root directory repository root.
3. Settings → Bindings: create D1 database binding named DB pointing to the database from step 1. Use a separate database for preview or leave preview unconfigured.
4. Settings → Variables and Secrets: set ADMIN_PASSWORD and VIEWER_CODE as different high-entropy secrets (at least 12 characters, preferably random 20+), SESSION_SECRET as an independent random secret of at least 32 characters. Set STUDENT_NAME as a variable (e.g. the student's preferred display name). Do not commit these values.
5. Redeploy. Visit /admin, enter the admin password and save a test record. Visit / in a separate browser session and enter the viewer code. Verify that the viewer can read but cannot write, then remove the test record before sharing.
6. Rotate SESSION_SECRET to revoke all existing signed sessions; rotating a password alone does not invalidate issued sessions. Viewer sessions expire after 30 days; admin after 12 hours. Login attempts are limited per IP in 15-minute windows. Use HTTPS only.

## Features
- Add/edit/deactivate/reorder exam types. Existing results retain their actual question counts. Changing a name changes its display for all dates.
- Create/edit/delete a dated record with per-exam question counts and optional notes.
- Dashboard has date filters, scores, weighted accuracy, per-area trend, previous/current four-week comparison and monthly aggregation.
- No sample records. No anonymous score API. Viewer role is read-only; server checks authorization on every API request.
- Database is deliberately single-student; no public registration. For multiple students, add student-scoped authorization and data model first.

## Verification
Run npm test to check syntax and npm run build for static output. Cloudflare D1 integration requires the actual binding and secrets; these cannot be inferred from the repository. For the production smoke test use distinct browser sessions and verify login failures, duplicate dates, zero correct answers, archived exam history, and authorization.
