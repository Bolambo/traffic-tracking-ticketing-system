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

The owner reported that the real Administrator → Traffic Officer invitation flow succeeded for John Aldric: invitation email received and accepted, password established, login succeeded, and the application displayed the Traffic Officer role with Active status. This does not establish live sign-in evidence for every role or live deactivation/logout behavior. The automated predicate/navigation tests and the recorded SQL permission test cover the relevant role/RLS rules. Do not use a real person's account for further tests without owner authorization. Use authorized accounts to verify:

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

## Phase 4 roads and traffic reports

The Phase 4 schema is represented by two additive migrations, in this order:

1. supabase/migrations/20261212000100_create_roads.sql
2. supabase/migrations/20261212000200_create_traffic_reports.sql

These migrations add road records, role-scoped RLS, audit metadata, immutable officer reports, the server-authorized report submission function, and the current-road-condition view. They do not seed roads or reports and do not add an expiry or validity period. On 12/12/2026, the owner reported that both migrations were manually applied to `Oscar Project` (`esghtnxzxsnopsnfsbtl`) and verified the expected tables, enum, view, indexes, submit function, and RLS policies. Codex could not independently inspect the migration ledger or database schema during the follow-up, so this is owner-reported evidence and Phase 4 tracking remains unverified.

### Supabase CLI access

The official Supabase CLI is pinned as the project dev dependency `supabase@3.6.0` and is run with `npx supabase`. The installation follows the [official CLI guide](https://supabase.com/docs/guides/local-development/cli/getting-started). On the Windows development environment (Node.js v24.11.1, npm v11.6.2), npm initially could not verify the registry certificate; setting `NODE_OPTIONS=--use-system-ca` for the registry request succeeded without disabling TLS verification. The project reference stored in `supabase/.temp/project-ref` and the host parsed from `.env.local` both matched `esghtnxzxsnopsnfsbtl` on 12/12/2026; secret values were not displayed. The CLI reports v3.6.0. On 13/12/2026, the owner confirmed completing `npx supabase login`. The targeted migration-list command resolved `Oscar Project` and `esghtnxzxsnopsnfsbtl` (`production`), but then failed while initializing the login role with a transport error; the general project listing also failed with a CLI transport error. Remote migration history is still unverified. Never paste access tokens or database passwords into chat or commit them.

After login, confirm project identity before any remote command:

```powershell
npx supabase projects list
npx supabase migration list --remote=esghtnxzxsnopsnfsbtl
```

The first command must show **Oscar Project** with reference `esghtnxzxsnopsnfsbtl`. Do not continue if the identity differs. The second command is read-only. If it confirms that both already-applied Phase 4 versions are absent and the local files and remote objects match, use the command below and accept its ordinary confirmation prompt. If only one version is absent, pass only that version to `migration repair`; stop if the ledger differs from the expected state.

```powershell
npx supabase migration repair 20261212000100 20261212000200 --status applied --remote=esghtnxzxsnopsnfsbtl
npx supabase migration list --remote=esghtnxzxsnopsnfsbtl
```

Never run `supabase db push` or either Phase 4 migration SQL file as part of this tracking repair. Official references: [CLI migration repair](https://supabase.com/docs/reference/cli/supabase-migration-repair) and [CLI migration list](https://supabase.com/docs/reference/cli/supabase-migration-list).

Before further database work, verify the linked reference is the owner-authorized Oscar Project (esghtnxzxsnopsnfsbtl), inspect the actual `supabase_migrations.schema_migrations` schema and rows, confirm Phase 2 version 20261209000100 and determine whether Phase 4 versions 20261212000100 and 20261212000200 are recorded. Dashboard SQL Editor execution does not automatically update Supabase migration history. Reconcile only through the official tracking mechanism after inspecting its schema; do not blindly insert ledger rows or rerun either migration. Preserve all existing users and records; do not reset or drop the database.

If CLI access is unavailable, run these read-only checks in the Dashboard SQL Editor for the exact project. First confirm the ledger exists and inspect its actual columns:

```sql
select to_regclass('supabase_migrations.schema_migrations') as migration_ledger;

select column_name, data_type, ordinal_position
from information_schema.columns
where table_schema = 'supabase_migrations'
  and table_name = 'schema_migrations'
order by ordinal_position;
```

If the ledger exists and includes `version`, list only recorded versions:

```sql
select version
from supabase_migrations.schema_migrations
order by version;
```

If the schema is confirmed to match the two applied migration files and one or both Phase 4 versions are absent, the supported CLI history-only reconciliation is `supabase migration repair <version> --status applied --remote=esghtnxzxsnopsnfsbtl`, once per missing version. Supabase documents `migration repair` as updating migration history without applying migration SQL. Do not run `db push` to reapply manually executed SQL. Verify afterward with `supabase migration list --remote=esghtnxzxsnopsnfsbtl`. Official references: https://supabase.com/docs/guides/deployment/database-migrations and https://supabase.com/docs/reference/cli/supabase-migration-repair.

The owner reports that the migrations have been applied. A subsequent SQL Editor attempt of `supabase/tests/roads_and_traffic_reports_check.sql` failed at the inactive-road assertion with SQLSTATE `22023`. The final `ROLLBACK` must not be assumed to have run. A read-only CLI residue query was attempted on 13/12/2026 but failed before SQL execution with a Supabase API transport error, so whether that failed editor run left committed fixture rows is unverified.

To check for residue, first close/reconnect the failed SQL Editor session, then run this read-only query in a fresh SQL Editor tab on the exact Oscar Project. It returns matching records only; do not delete any results. An empty result means no committed rows with these test fixture identities/codes were found:

```sql
with fixture_users(id, email) as (
  values
    ('40000000-0000-4000-8000-000000000001'::uuid, 'phase4-admin@example.test'),
    ('40000000-0000-4000-8000-000000000002'::uuid, 'phase4-officer@example.test'),
    ('40000000-0000-4000-8000-000000000003'::uuid, 'phase4-finance@example.test'),
    ('40000000-0000-4000-8000-000000000004'::uuid, 'phase4-inactive@example.test')
),
fixture_road_codes(road_code) as (
  values
    ('TST-ROAD-A'), ('TST-ROAD-B'), ('TST-ROAD-OLD'), ('TST-INVALID'),
    ('TST-OFFICER'), ('TST-FINANCE'), ('TST-INACTIVE')
),
residue as (
  select 'auth.users'::text as object_name, u.id::text as record_id, coalesce(u.email, '') as details
  from auth.users u
  join fixture_users f on u.id = f.id or lower(u.email) = lower(f.email)

  union all

  select 'public.profiles', p.id::text, coalesce(p.email, '')
  from public.profiles p
  join fixture_users f on p.id = f.id or lower(p.email) = lower(f.email)

  union all

  select 'public.roads', r.id::text, concat_ws(' | ', r.road_code, r.name, r.area)
  from public.roads r
  where upper(btrim(r.road_code)) in (select road_code from fixture_road_codes)
     or r.id = '49999999-0000-4000-8000-000000000001'::uuid

  union all

  select 'public.traffic_reports', tr.id::text,
         concat_ws(' | ', r.road_code, tr.condition::text, tr.reporting_officer_id::text, tr.submitted_at::text)
  from public.traffic_reports tr
  join public.roads r on r.id = tr.road_id
  where upper(btrim(r.road_code)) in (select road_code from fixture_road_codes)
)
select *
from residue
order by object_name, record_id;
```

If any rows appear, stop; review them with the owner and do not delete them as test cleanup without separate authorization. This query detects committed fixture residue. Closing/reconnecting the failed SQL Editor session also discards any uncommitted transaction that the editor may still hold.

Before any future test run, check every fixed fixture identity and road code for conflicts with this read-only precheck in the Dashboard SQL Editor or through the authenticated CLI:

```sql
with fixture_users(id, email) as (
  values
    ('40000000-0000-4000-8000-000000000001'::uuid, 'phase4-admin@example.test'),
    ('40000000-0000-4000-8000-000000000002'::uuid, 'phase4-officer@example.test'),
    ('40000000-0000-4000-8000-000000000003'::uuid, 'phase4-finance@example.test'),
    ('40000000-0000-4000-8000-000000000004'::uuid, 'phase4-inactive@example.test')
),
fixture_road_codes(road_code) as (
  values
    ('TST-ROAD-A'), ('TST-ROAD-B'), ('TST-ROAD-OLD'), ('TST-INVALID'),
    ('TST-OFFICER'), ('TST-FINANCE'), ('TST-INACTIVE')
),
fixture_checks as (
  select
    'auth/profile'::text as fixture_type,
    u.id::text as fixture_key,
    u.email as fixture_value,
    exists (
      select 1 from auth.users a
      where a.id = u.id or lower(a.email) = lower(u.email)
    ) as auth_conflict,
    exists (
      select 1 from public.profiles p
      where p.id = u.id or lower(p.email) = lower(u.email)
    ) as profile_conflict,
    null::boolean as road_conflict
  from fixture_users u

  union all

  select
    'road_code', null::text, c.road_code,
    null::boolean, null::boolean,
    exists (
      select 1 from public.roads r
      where upper(btrim(r.road_code)) = c.road_code
    )
  from fixture_road_codes c

  union all

  select
    'road_id', '49999999-0000-4000-8000-000000000001', 'invalid-road-reference sentinel',
    null::boolean, null::boolean,
    exists (
      select 1 from public.roads r
      where r.id = '49999999-0000-4000-8000-000000000001'::uuid
    )
)
select *
from fixture_checks
order by fixture_type, fixture_key nulls last, fixture_value;
```

The precheck must return 12 rows: four `auth/profile`, seven `road_code`, and one `road_id`; every non-null conflict flag must be `false`. If any flag is true, do not run the fixture test until the owner resolves the collision.

The failed inactive-road assertion had selected `TST-ROAD-OLD` as the authenticated Traffic Officer. The `roads_select_active_or_administrator` RLS policy hides that inactive road from the officer, so the subquery returned `NULL`. `submit_traffic_report` checks null road/condition arguments first and raises `22023` before its inactive-road branch raises `23503`. The test is corrected to capture the road ID under `service_role` into a transaction-local setting and pass that non-null ID in the officer assertion. The migration's validation order and RLS policy are unchanged. This correction has not been run against the database.

Once the residue query returns no rows and the fixture precheck is clear, execute the complete corrected test file as a single unit. The authenticated CLI supports a SQL file, or the owner can paste the **entire** file into the Dashboard SQL Editor and run it once:

```powershell
npx supabase db query --remote=esghtnxzxsnopsnfsbtl --file supabase/tests/roads_and_traffic_reports_check.sql
```

Do not add `--read-only`: the script deliberately inserts and updates only inside its explicit transaction, ending in `ROLLBACK`. Do not select or execute statements individually. Expected evidence is a successful command with no raised assertion errors (the SQL Editor may display the `PASS:` notices and final `ROLLBACK`; a CLI may not relay notices). Rerun the fixture precheck after the test and confirm all conflict flags remain false; that establishes the rollback left no fixture records. The current-condition comparisons use `IS DISTINCT FROM`, and the report-identity/timestamp assertion explicitly rejects a null timestamp so null values cannot silently satisfy the test. This assertion hardening was statically reviewed on 12/12/2026 but has not yet been executed against the database. Do not treat an unexecuted script as a passed test.

For the visual test, an administrator must enter a road identifier, name, area and coordinates verified for that specific location. No Enugu coordinates are preloaded. A Traffic Officer can then submit an observation for the active road; the report timestamp and officer identity come from the database function, and the dashboard reflects the latest observation. Phase 5 freshness and expiry behavior is not part of these migrations.
