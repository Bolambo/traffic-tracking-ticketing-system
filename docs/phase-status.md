# Phase Status and Approval Register

**Roadmap:** `docs/implementation-roadmap.md` Version 1.0  
**Current project state:** Phase 1 approved and committed; Phase 2 accepted by the owner, completion commit and push in progress
**Implementation status:** Phase 2 Approved/Complete; Phase 3 remains Not started
**Current authorised implementation phase:** Phase 2 — Database foundation and authentication
**Last updated:** 12/12/2026

## Status definitions

- **Not started:** No implementation work has been authorised or performed.
- **In progress:** Owner has authorised the phase and work is underway.
- **Ready for owner review:** Tasks and developer checks are complete; owner inspection/approval is pending.
- **Approved:** Owner has inspected the result and explicitly approved the phase.
- **Blocked:** Work cannot continue because of a documented blocker.

Only the project owner can mark a phase Approved.

## Phase register

| Phase | Name | Status | Owner approval |
|---|---|---|---|
| 1 | Project foundation and environment | Approved | Approved 09/12/2026 |
| 2 | Database foundation and authentication | Approved | Approved 12/12/2026 |
| 3 | Application shell and main dashboard | Not started | Pending |
| 4 | Road management and traffic monitoring | Not started | Pending |
| 5 | Traffic freshness and incident management | Not started | Pending |
| 6 | Vehicle and offender management | Not started | Pending |
| 7 | Violation management and electronic ticketing | Not started | Pending |
| 8 | Payments and receipts | Not started | Pending |
| 9 | Reports, analytics and audit management | Not started | Pending |
| 10 | Testing, security, deployment and defence | Not started | Pending |

## Current checkpoint

The project owner formally approved Phase 1 and authorised Phase 2 in a user instruction dated 09/12/2026. Phase 1 completion commit `c9ad857` was verified on `main` with a clean working tree before Phase 2 began. The permanent commit gate is recorded in `AGENTS.md` and decision D-026. For Phase 2, the owner explicitly authorized the existing project `Oscar Project`, reference `esghtnxzxsnopsnfsbtl`, URL `https://esghtnxzxsnopsnfsbtl.supabase.co`; the local linked reference and URL host match. The Dashboard branch is labelled `main / PRODUCTION`; per the owner's direction, this label alone was not treated as evidence of a live customer-facing application. Before migration, read-only Dashboard SQL on this exact project found `auth.users = 0`, `public.profiles` absent, `supabase_migrations.schema_migrations` absent, and no application-owned public objects. The Auth page's “Total: 10 users (estimated)” was metadata only; it did not match Auth records. The existing Phase 2 migration was applied in a transaction through the Dashboard SQL Editor after the CLI could not initialize its remote login role; the migration ledger records `20261209000100`. The plain-SQL permission script completed as one transaction and ended with `ROLLBACK`. The owner subsequently reported a successful administrator invitation, email acceptance, password setup, login, and correct active Traffic Officer profile for John Aldric. Phase 3–10 remain Not started.

## Phase 1 evidence

- **Authorised by:** Project owner, via the continuation request
- **Authorisation date:** 09/12/2026
- **Scope/increment:** Next.js App Router foundation, TypeScript, Tailwind CSS, structural placeholders for the complete approved starting tree, environment placeholders, setup documentation and local run verification
- **Files changed:** `.env.example`, `.gitignore`, `README.md`, `eslint.config.mjs`, `next.config.ts`, `package.json`, `package-lock.json`, `tsconfig.json`, `src/app/*`, existing component/module/Supabase boundary READMEs, `.gitkeep` placeholders in 40 approved leaf directories, comment-only `supabase/seed.sql`, and this status record
- **Database migrations:** None; database setup is outside Phase 1
- **Tests/commands executed:** Original `npm install --no-audit --no-fund` (npm cache redirected to the temporary directory); structural directory/placeholder verification; `npm run typecheck`; `npm run lint`; `npm run build`; `git diff --check`; `Invoke-WebRequest http://localhost:3000`
- **Actual results:** Dependency install succeeded (353 packages); npm reported an ESLint peer-dependency override warning. On structural correction, all 40 expected leaf directories and their `.gitkeep` placeholders were present; `supabase/seed.sql` contains only a SQL comment. TypeScript check passed, ESLint passed, and the production build passed with `/` and `/_not-found` statically generated. The local HTTP request returned 200 and the response included the project title and Phase 1 label. At Phase 1 completion no application, business, authentication, schema, migration, or test functionality had been added. `.env.example` was not ignored; `.env.local` was absent. Owner approval is recorded below. Phase 1 completion commit: `c9ad857`.
- **Local preview URL:** http://localhost:3000 (development server is running)
- **Owner inspection notes:** Project owner formally approved Phase 1 in a user instruction dated 09/12/2026.
- **Outstanding issues:** npm install reported an ESLint peer-range override warning; lint and build passed with the generated scaffold versions. No Phase 1 acceptance item remains open.
- **Ready for owner review date:** 09/12/2026
- **Owner approval decision/date:** Approved 09/12/2026; project owner explicitly approved Phase 1 and authorised Phase 2.

## Phase 2 evidence

- **Authorised by:** Project owner, via user instruction
- **Authorisation date:** 09/12/2026
- **Scope/increment:** Supabase database foundation, migrations, profiles and role model, login/logout/session handling, administrator-managed users, activation/deactivation, role-aware navigation, RLS, server-side authorization, permission tests, and invitation acceptance/password setup
- **Files changed:** This invitation correction updates `.env.example`, `docs/phase-status.md`, `docs/supabase-phase-2-setup.md`, `src/app/(auth)/auth/set-password/page.tsx`, `src/app/(auth)/login/page.tsx`, `src/app/auth/callback/page.tsx`, `src/lib/app-url.ts`, `src/modules/auth/actions/password-setup.ts`, `src/modules/auth/actions/user-management.ts`, `src/modules/auth/components/password-setup-form.tsx`, `src/modules/auth/utils/invitation-fragment.ts`, and adds `tests/unit/invitation-fragment.test.mjs`. It replaces the initial server callback route with the client callback page. Earlier Phase 2 changes remain part of the existing uncommitted working tree. No commit or push was made.
- **Database migrations:** Before migration, the Dashboard SQL Editor confirmed zero `auth.users`, no `public.profiles`, no `supabase_migrations.schema_migrations`, and no application-owned public relations, routines, enums/domains, triggers, or policies. The version-controlled migration `supabase/migrations/20261209000100_create_profiles_and_auth_roles.sql` was applied only to `Oscar Project` (`esghtnxzxsnopsnfsbtl`) as one transaction. Because the linked CLI failed while initializing the remote login role (`TransportError`), the Dashboard SQL Editor transaction created the standard `supabase_migrations` schema/ledger, applied the existing migration, inserted version `20261209000100`, and enabled RLS on the ledger table when prompted. Post-apply read-only verification found one migration row, zero Auth users, zero profiles, RLS enabled on profiles, one `app_role` enum, three expected triggers, and one profile policy. No destructive DDL or replacement migration was used.
- **Tests/commands executed:** On 11/12/2026, `npm run lint` and `npm run build` passed. The first parallel `npm run typecheck` attempt hit missing `.next/dev/types` during concurrent Next.js build generation; after restarting the local dev server and allowing type generation to settle, the sequential `npm run typecheck` passed. `/login` returned 200; unauthenticated `/dashboard` and `/users` returned 307 redirects to `/login`. The invalid-login UI check and the complete Dashboard SQL permission transaction results remain recorded above. `git diff --check` passed after this status update, with only existing LF-to-CRLF working-copy warnings.
- **Actual results:** At migration preflight, the exact Auth row count was zero; the Dashboard's estimated total of 10 did not represent actual Auth records. The owner later reported an administrator successfully invited John Aldric as a Traffic Officer; John received and accepted the email invitation, set his password, logged in, and Oscar displayed the assigned Traffic Officer role and Active status. The Auth settings page was previously inspected and showed **Allow new users to sign up** off and **Confirm email** on. Source review confirms administrator-only invitation and account update actions, server-side active-role checks, and active-profile protection for dashboard routes. The transaction-scoped SQL permission check was previously run against the authorized project and rolled back. No records were changed during this final review.
- **Local preview URL:** Existing development server at http://localhost:3000; route smoke checks were run against it.
- **Owner inspection notes:** The owner reported the complete real invitation/password/login flow for John Aldric on 12/12/2026 and requested Phase 2 acceptance, commit and push.
- **Outstanding issues:** No live deactivation was performed during this final review because the owner prohibited modifying account/database records. The inactive-profile predicate is covered by automated unit tests and is called by login and protected-route authorization. Role predicate/navigation behavior is covered for all three roles; `/users` and its server actions require an active administrator. Supabase profile RLS, officer self-read, administrator reads, protected writes, final-administrator protection, and cascade assertions were previously tested in the complete rollback-only SQL script. John’s owner-reported test verifies the real invitation, password setup and active Traffic Officer login; it does not independently verify a live logout or live denial attempt by each role. No production database records were changed.
- **Ready for owner review date:** 12/12/2026
- **Owner approval decision/date:** Approved 12/12/2026 in the owner's final Phase 2 acceptance/commit instruction; live invitation evidence supplied by owner.

### Invitation acceptance correction — 11/12/2026

- **Finding:** The admin invitation action had no `redirectTo`, and the app initially had no callback or password setup page. A server callback expecting `token_hash` cannot consume Supabase's default `{{ .ConfirmationURL }}` invite flow: Supabase verifies the one-time link, then the browser receives the session in a URL fragment, which is never sent to the server.
- **Correction:** Added `redirectTo` using `APP_BASE_URL`, replaced the token-hash route with a browser callback that reads and removes the implicit-flow fragment, and bridges the session through a same-origin Server Action into the existing Supabase SSR cookie client. The action revalidates the session with Supabase Auth and requires an invited user with a profile. Added the password setup form/page; setting a password never changes role or activation, and login remains subject to the active-profile check. Supabase's default invite email remains unchanged; no custom SMTP or email provider is used. No public signup or Phase 3 functionality was added.
- **Checks run for this increment:** Four Node built-in callback-fragment assertions passed for valid invite fragments, non-invite flow rejection, incomplete/error fragments, and oversized fragments. Node emitted a `MODULE_TYPELESS_PACKAGE_JSON` performance warning when loading the TypeScript helper; tests still passed. The first typecheck saw a stale `.next/types` reference to the replaced route file; after `npm run build` regenerated route types, `npm run typecheck` passed. `npm run lint`, `npm run build`, and `git diff --check` passed. Git reported only existing LF-to-CRLF working-copy notices.
- **Not run:** No live email/token round-trip, database command, invitation resend, or account creation. The owner-reported Traffic Officer account was not altered. Since its invitation link was already clicked, its one-time token is not assumed reusable. A read-only status check and owner-approved recovery method are needed before testing that same account; otherwise test with a new owner-approved disposable invite.
- **Phase 2 state:** Blocked pending real invitation/password round-trip and administrator activation, plus signed-in role, deactivation and route-access acceptance. The existing account's confirmation state and invite eligibility have not been independently verified. Phase 3 remains Not started.

### Focused Phase 2 completion review — 12/12/2026

- **Review:** Rechecked the default Supabase invitation redirect, browser-fragment parser, SSR session establishment, password setup, login/logout, profile retrieval, account invitation/update actions, role navigation, protected layouts, server-side role guards, migration and plain-SQL RLS assertions. The default invite flow is consistent with Supabase's unchanged `{{ .ConfirmationURL }}` template: Supabase verifies the link, the browser receives an invite session fragment at `/auth/callback`, and the callback validates the session before writing SSR cookies.
- **Correction:** Centralized active-profile and active-role predicates and reused them in login, protected-role checks, and administrator account actions. This keeps inactive-profile and role decisions consistent. Password setup still calls only Supabase Auth `updateUser({ password })`; it does not update profile role or activation. Added built-in Node tests for active/inactive profile and role decisions and role navigation. No database objects, accounts, dependencies, email settings, or later-phase functionality were changed.
- **Checks executed:** `node --experimental-strip-types --test tests/unit/*.test.mjs` — 8 passed, 0 failed (Node emitted only `MODULE_TYPELESS_PACKAGE_JSON` performance warnings); `npm run typecheck` — passed; `npm run lint` — passed; `npm run build` — passed and generated `/auth/callback`, `/auth/set-password`, `/dashboard`, `/login`, and `/users`; unauthenticated `GET /dashboard` and `GET /users` returned 307 to `/login`; `git diff --check` — passed after this documentation update, with only existing LF-to-CRLF working-copy notices.
- **Previously recorded database evidence:** The migration `20261209000100` and `supabase/tests/profiles_and_roles_check.sql` were applied/run against the owner-authorized Oscar project in the Dashboard SQL Editor; the test ran as a complete transaction and ended with `ROLLBACK`. This review did not rerun database commands. Existing recorded SQL assertions cover profile creation/defaults, officer self-read, administrator profile reads, anonymous denial, authenticated profile-update denial, last-active-administrator protection, and the approved Auth-user/profile cascade.
- **Not verified in this review:** No real invitation email/token round-trip, password update for a live user, activation followed by login, deactivation of a signed-in user, or live role-route attempt was performed. No user or database record was changed. The existing account's confirmation/invite eligibility and the live Supabase redirect allowlist remain unverified. The local `.env.local` does not set `APP_BASE_URL`; development falls back to `http://localhost:3000`, so the needed local allowlist entry is `http://localhost:3000/auth/callback`.
- **Phase 2 state:** Blocked pending owner verification of the live callback allowlist and an eligible existing/owner-authorized invitation test, followed by password setup, administrator activation, login, role, and deactivation checks. Phase 3 remains Not started.

### Final Phase 2 acceptance — 12/12/2026

- **Owner-reported live test:** An administrator created John Aldric's Traffic Officer account; the invitation email was received and accepted; John set his password and logged in; Oscar displayed Traffic Officer and Active. This is owner-reported evidence, not a test email sent or account action performed by Codex.
- **Acceptance review:** Login and invitation/password setup are accepted from the owner-reported end-to-end test. Unauthenticated `/dashboard` and `/users` requests returned 307 to `/login`. Unit tests cover active/inactive profile gates, matching/mismatched Administrator, Traffic Officer, and Finance Officer roles, and role-aware navigation. The `/users` page and both account server actions require an active Administrator. Public signup remains disabled per the previously inspected Auth setting and the application has no public signup route. The existing migration and rollback-only SQL permission test provide the recorded RLS/last-active-administrator/cascade evidence. Logout was source-reviewed (`signOut` followed by redirect to `/login`) but was not part of the owner-reported live journey. No live account was deactivated or modified during this review.
- **Automated checks on 12/12/2026:** `node --experimental-strip-types --test tests/unit/*.test.mjs` — 8 passed, 0 failed; `npm run typecheck` — passed; `npm run lint` — passed; `npm run build` — passed; unauthenticated smoke requests to `/`, `/dashboard`, and `/users` returned 307 to `/login`; `git diff --check` — passed. Node emitted only `MODULE_TYPELESS_PACKAGE_JSON` performance warnings. The SQL script was not rerun in this final review.
- **Files:** Phase 2 implementation and migration, setup/decision/status documentation, dependency-free unit tests, and `.gitignore` protection for local Supabase CLI metadata. `.env.local`, `supabase/.temp/`, `node_modules/`, and `.next/` are excluded from Git.
- **Owner approval:** Phase 2 approved 12/12/2026. Phase 3 remains Not started.

## Phase evidence template

For each authorised phase, record:

- **Authorised by:**
- **Authorisation date:**
- **Scope/increment:**
- **Files changed:**
- **Database migrations:**
- **Tests/commands executed:**
- **Actual results:**
- **Local preview URL:**
- **Owner inspection notes:**
- **Outstanding issues:**
- **Ready for owner review date:**
- **Owner approval decision/date:**

## Change history

- 09/12/2026 — Initial phase register prepared. All implementation phases remain Not started.
- 09/12/2026 — Project owner authorised Phase 1. Foundation implementation started; later phases remain Not started.
- 09/12/2026 — Added structural placeholders to match the approved Phase 1 starting tree; added no Phase 2 or later functionality.
- 09/12/2026 — Project owner formally approved Phase 1 and authorised Phase 2. Phase 1 commit `c9ad857` was verified with a clean working tree before Phase 2 work began.
- 09/12/2026 — Phase 2 implementation started; live Supabase integration credentials and test accounts are pending.
- 09/12/2026 — Phase 2 status table aligned with the recorded in-progress implementation; no owner approval recorded.
- 09/12/2026 — Added Phase 2 profile/auth implementation, migration, pgTAP permission suite, and nonproduction setup guidance. Typecheck, lint, production build, diff check, login-page smoke check, and unauthenticated protected-route redirect check passed; remote Supabase acceptance remains pending project and account setup.
- 09/12/2026 — Phase 2 marked Blocked because the required nonproduction Supabase project, CLI, environment values, and disposable role accounts are not available. No owner approval or Phase 2 completion commit recorded.
- 10/12/2026 — Owner approved the final-active-administrator safeguard and Auth-user/profile cascade; recorded as D-027 and D-028. Source-only Phase 2 review completed. No application/migration files changed and no database commands/tests run. Owner reports `traffic-ticketing-test` is available; integration acceptance remains pending authorization and evidence.
- 10/12/2026 — Removed pgTAP from the permission-check workflow and replaced it with a transaction-scoped plain-SQL assertion script; simplified duplicate officer navigation constants; updated test-project setup guidance. Typecheck, lint, build, and diff checks are recorded for this increment. DB acceptance remains unrun; invite-failure deletion cleanup remains unchanged for owner review.
- 10/12/2026 — Set the Node.js engine range consistently to `^22.13.0 || >=24.0.0`; removed invite-failure Auth deletion and recorded inactive-account recovery as D-029. Typecheck, lint, build, and diff check passed. The Dashboard at the supplied project reference showed `Oscar Project / main PRODUCTION`, so the migration and all remote database/Auth checks were stopped pending nonproduction target reconciliation.
- 10/12/2026 — Owner authorized the existing `Oscar Project` reference `esghtnxzxsnopsnfsbtl` for Phase 2; local linked reference and URL host matched. Typecheck, lint, build, `/dashboard` unauthenticated redirect, and `/login` rendering passed. Signup remained disabled. Final Auth Users view showed an empty state and an estimated total of 10 simultaneously, conflicting with the earlier zero-user check; migration and SQL permission test were not run. Phase 2 remains Blocked pending reconciliation and remaining acceptance checks.
- 11/12/2026 — Dashboard SQL resolved the Auth estimate discrepancy: `auth.users` contained 0 rows, `public.profiles` and the migration ledger were absent, and no application-owned public objects existed. Applied the existing Phase 2 migration to the owner-authorized `Oscar Project` reference `esghtnxzxsnopsnfsbtl` in a Dashboard SQL Editor transaction and recorded version `20261209000100`. The complete SQL permission script returned without error and ended in `ROLLBACK`; the SQL Editor did not show individual `RAISE NOTICE` text, and a read-only follow-up confirmed 0 Auth users, 0 profiles, and 1 migration row. Typecheck, lint, build, diff check, invalid login, and unauthenticated route checks passed. Signup remains disabled. Valid sign-in/logout and signed-in role/account lifecycle checks await owner-provisioned test accounts. Phase 2 remains Blocked; no commit, push, or Phase 3 work.
- 11/12/2026 — Rechecked Auth settings: public signup remains disabled and email confirmation is enabled. Reviewed the invite, role authorization, session refresh, and account activation code; no test users or database rows were created. Because no administrator exists, the app cannot use its own invitation workflow to bootstrap. The existing setup guide's Dashboard-first-user plus one-time profile promotion requires explicit owner authorization and accessible owner-controlled test inboxes. Lint/build passed; typecheck passed on sequential rerun after a generated-type race. Phase 2 remains Blocked pending owner approval and account setup.
- 11/12/2026 — Investigated the Traffic Officer invitation failure. The admin invitation action had no `redirectTo`, and the app had no Auth callback or password setup page; login correctly rejected the inactive profile. Added an explicit application callback URL, a server-side `verifyOtp` handler restricted to invitation tokens, an invitation-status-checked password update action, and a password setup page that does not change role or activation. Successful password setup signs out; inactive accounts are directed to wait for administrator activation. The callback requires the Supabase Invite user email template to send `{{ .TokenHash }}` as `token_hash` to `{{ .RedirectTo }}` and the application callback URL to be allow-listed; this external configuration was documented, not changed. No invitation was resent, no user was created, and no database command was run. Actual token verification and account lifecycle remain untested pending owner approval/configuration.
- 11/12/2026 — Corrected the callback to support Supabase's unchanged default `{{ .ConfirmationURL }}` invitation template. Default invite links verify at Supabase Auth and return session credentials in a browser fragment; the fragment is not sent to the app server. The callback now removes the fragment from history, submits it through a same-origin Server Action, validates the session and invited profile with Supabase, and stores SSR cookies. The setup guide no longer requires template editing or custom SMTP. Four fragment parser tests passed; typecheck, lint, build and diff check passed after regenerating Next route types. No invitation, account record, or database state was changed. Full acceptance remains blocked pending a fresh authorized invite or owner-approved recovery path for the already-clicked invitation.
- 12/12/2026 — Centralized and unit-tested active-profile/role decisions used by login, protected-role guards and administrator account actions; added role-navigation tests. Eight Node tests, typecheck, lint and production build passed. No live email, user, Auth or database operation was performed. Phase 2 remains Blocked pending live invitation/password and account activation/access checks; Phase 3 remains Not started.
- 12/12/2026 — Owner reported successful real invitation acceptance, password setup and Active Traffic Officer login for John Aldric. Reviewed Phase 2 auth/admin/RLS protections, reran eight unit tests, typecheck, lint, production build and unauthenticated route checks; updated account-state evidence and marked Phase 2 approved. No user or database records were changed. Phase 3 remains Not started.
