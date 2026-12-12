# Phase 2 Supabase setup and acceptance

The owner authorized the existing Supabase project **Oscar Project**, reference `esghtnxzxsnopsnfsbtl`, URL `https://esghtnxzxsnopsnfsbtl.supabase.co`, for Phase 2 development and testing. The local Supabase linked-reference file and `.env.local` URL host match this reference. The Dashboard labels its branch `main / PRODUCTION`; the owner confirmed that this label alone does not establish a live customer-facing application and directed us to use this existing project. Do not create another project. Read-only preflight before migration found zero rows in `auth.users`, no `public.profiles`, no prior migration ledger, and no application-owned public database objects. The Auth Users page estimated 10 users, but that estimate did not represent database records. The version-controlled Phase 2 migration is applied and recorded as `20261209000100`; do not apply it again or reset the database. The owner later reported a successful real invitation, password setup, and Traffic Officer login for John Aldric. The review below records which other role and negative-path checks were verified by source, automated tests and the prior SQL permission test.

An owner-reported existing inactive Traffic Officer invitation was not altered during the callback correction. The owner subsequently reported a separate successful invitation acceptance and login for John Aldric; no credentials or user records were handled by Codex.

## Project configuration

1. Confirm the Supabase CLI is linked to **Oscar Project** (`esghtnxzxsnopsnfsbtl`) before any database operation. The project reference is the target identity check; do not switch projects based only on a dashboard branch label. The owner authorized this project for development/testing.
2. In Supabase Auth settings, verify **Allow new users to sign up** is disabled. The application has no public registration route; the project setting must also reject direct signup requests.
3. Confirm `.env.local` uses this project's URL, publishable key, and server-only secret/service-role key. Never paste keys into chat or commit `.env.local`.
4. The owner-authorized versioned migration `supabase/migrations/20261209000100_create_profiles_and_auth_roles.sql` has been applied to Oscar Project. The Dashboard SQL Editor ledger contains version `20261209000100`; verify that record before any future migration work. Do not reapply it, reset the database, drop data, or alter unrelated objects. The CLI could not initialize its remote login role, so the migration and ledger were applied together in the Dashboard SQL Editor transaction.

5. Restart the local Next.js server after changing environment values.

## Invitation acceptance and password setup

Set the server-side `APP_BASE_URL` to the canonical application origin (for local development, `http://localhost:3000`). Add the exact callback URL `${APP_BASE_URL}/auth/callback` to Supabase Auth's allowed redirect URLs. Production must use HTTPS. The administrator invitation action supplies this URL as `redirectTo`. Keep Supabase's default **Invite user** email template with `{{ .ConfirmationURL }}`; no custom SMTP or email-template editing is required.

The default link first reaches Supabase Auth's `/auth/v1/verify` endpoint with its one-time invite token. After Supabase verifies it, the browser is redirected to `/auth/callback` with an implicit-flow fragment containing `access_token`, `refresh_token`, `token_type=bearer`, and `type=invite`. Browsers do not send URL fragments to the server, so a server route handler cannot read this session handoff. The callback page reads the fragment in the browser, immediately removes it from browser history, and submits the tokens through a same-origin Next.js Server Action. The action validates the session with Supabase Auth, checks that the Auth user was invited and has a matching profile, then stores the session using the existing Supabase SSR cookie client. It returns no token values or provider errors to the page. The page then navigates to `/auth/set-password`.

The password form verifies the authenticated user and invitation status before calling Supabase Auth to update that user's password. It never changes the profile role or activation state. The session is then signed out; inactive users are told to wait for administrator activation, while already-active invitees can sign in normally. Login and protected-route authorization continue to enforce `profiles.is_active`.

A consumed or expired invitation link cannot be assumed reusable. Do not alter an existing account or send another invitation until the owner approves the recovery test step.

## First administrator

An administrator must exist before the application can invite other accounts. The pre-migration database had no Auth users. The owner has since reported an administrator-created invitation for John Aldric, confirming that the application administrator workflow was available. The following first-administrator bootstrap instructions are retained only for future recovery if the project has no administrator; they are not part of ordinary account creation and must not be rerun against an established project without separate owner authorization. The one-time SQL below changes one profile row and does not alter the schema.

```sql
do $$
declare
  bootstrap_email text := 'replace-with-test-admin@example.test';
  matched_profiles integer;
begin
  select count(*) into matched_profiles
  from public.profiles
  where lower(email) = lower(bootstrap_email);

  if matched_profiles <> 1 then
    raise exception 'Expected exactly one profile for the bootstrap email; found %', matched_profiles;
  end if;

  update public.profiles
  set role = 'administrator'::public.app_role,
      is_active = true
  where lower(email) = lower(bootstrap_email);
end;
$$;
```

Sign in through `/login` using that owner-approved test account. Use the SQL bootstrap only for the initial administrator on the exact owner-authorized Oscar Project target; do not use it for ordinary account creation or against another project.

## Disposable permission accounts

The owner reported that the real Administrator → Traffic Officer invitation flow succeeded for John Aldric: invitation email received and accepted, password established, login succeeded, and Oscar displayed the Traffic Officer role with Active status. This does not establish live sign-in evidence for every role or live deactivation/logout behavior. The automated predicate/navigation tests and the recorded SQL permission test cover the relevant role/RLS rules. Do not use a real person's account for further tests without owner authorization. Use authorized accounts to verify:

- Active users can sign in; logout clears their session.
- Unauthenticated requests to `/dashboard` and `/users` are redirected to `/login`.
- Only administrators can open `/users`, invite users, and change roles or activation.
- Officer accounts can read only their own profile; active administrators can read all profiles under RLS.
- Deactivated users cannot access `/dashboard` after the profile is deactivated.
- Public signup requests are rejected by Supabase Auth.
- The last active administrator cannot be demoted or deactivated.

Record actual results in `docs/phase-status.md`. Do not change the existing account or database records just to reproduce a test the owner has already reported.

The dependency-free SQL permission check is in `supabase/tests/profiles_and_roles_check.sql`. It uses PostgreSQL `DO` assertions inside an explicit transaction and ends with `ROLLBACK`; it does not use pgTAP or another test framework. It was run in the Oscar Project Dashboard SQL Editor as one complete batch after verifying the exact project reference and applying the migration. At the time of that test, it returned without SQL error, and a subsequent read-only count query confirmed zero Auth users, zero profiles, and the one migration record. The SQL Editor displayed a `set_config` result row rather than individual `RAISE NOTICE` output. The script covers profile-trigger defaults, officer self-read, active-administrator reads, anonymous denial, authenticated write denial, last-active-administrator protection, and the approved Auth-user/profile cascade. This SQL check does not independently exercise application login/logout or live account deactivation.

Normal account management must use deactivation. Do not delete Auth users through the application; the approved database cascade removes a linked profile only if its Auth user is deleted outside normal account management. If an invitation succeeds but assigning its profile details fails, the Auth user and trigger-created inactive profile are retained. The administrator receives a recovery message and must verify/correct the inactive profile before granting access; do not send a duplicate invitation or delete the account as cleanup.
