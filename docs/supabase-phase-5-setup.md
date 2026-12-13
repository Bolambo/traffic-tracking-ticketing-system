# Supabase Phase 5 Database Procedure

This document covers the Phase 5 freshness and incident migrations and their rollback-only SQL checks. The Supabase project is `Oscar Project` (`esghtnxzxsnopsnfsbtl`). Verify the target reference and remote migration ledger before any database operation. Never reset the project or rerun an already recorded migration.

## Current reported state

- The owner confirms that both `20261213000100_add_traffic_report_freshness.sql` and `20261213000200_create_traffic_incidents.sql` were applied to `Oscar Project` (`esghtnxzxsnopsnfsbtl`), that `public.create_traffic_incident` exists, and that local/remote migration history is synchronized through all five migrations. The reported versions are `20261209000100`, `20261212000100`, `20261212000200`, `20261213000100`, and `20261213000200`.
- The owner has live-verified the freshness settings/states/expiry behavior and map update, along with Administrator and Traffic Officer incident creation, visibility, ownership, resolution and history workflows. The owner also confirms an Administrator successfully attached pictures to incidents.
- This is owner-confirmed evidence; it was not independently re-read in the current execution. The local linked project reference matches `esghtnxzxsnopsnfsbtl`, but the Supabase CLI in this execution has no available access token, and `psql` is unavailable. No remote SQL was run in this verification attempt.
- The freshness and incident rollback-only SQL permission tests were not run in this review, so their SQL output and fixture pre/post counts are not independently verified. Application unit tests do not establish database/RLS acceptance.

## Incident permission check (migration already applied)

The owner reports that the incident migration is already applied and its history is reconciled. Do not reapply or repair either Phase 5 migration based on this guide. When authenticated read-only access is available, verify the target project and migration ledger before running the permission check; stop if either differs from the owner-confirmed state.

Before the permission test, run this read-only fixture precheck in an authenticated SQL session for the verified project. Every count must be zero; otherwise stop and investigate without deleting records.

```sql
select
  (select count(*) from auth.users where id in (
    '50000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000002',
    '50000000-0000-4000-8000-000000000003',
    '50000000-0000-4000-8000-000000000004',
    '50000000-0000-4000-8000-000000000005'
  ) or email in (
    'phase5-incidents-admin@example.test',
    'phase5-incidents-officer-one@example.test',
    'phase5-incidents-officer-two@example.test',
    'phase5-incidents-finance@example.test',
    'phase5-incidents-inactive@example.test'
  )) as auth_users,
  (select count(*) from public.profiles where id in (
    '50000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000002',
    '50000000-0000-4000-8000-000000000003',
    '50000000-0000-4000-8000-000000000004',
    '50000000-0000-4000-8000-000000000005'
  ) or email like 'phase5-incidents-%@example.test') as profiles,
  (select count(*) from public.roads where road_code in ('TST-INC-ACTIVE', 'TST-INC-INACTIVE')) as roads,
  (select count(*) from public.traffic_reports report join public.roads road on road.id = report.road_id
    where road.road_code in ('TST-INC-ACTIVE', 'TST-INC-INACTIVE')) as traffic_reports,
  (select count(*) from public.traffic_incidents where road_code in ('TST-INC-ACTIVE', 'TST-INC-INACTIVE')) as incidents;
```

If all counts are zero, execute the complete `supabase/tests/traffic_incidents_check.sql` file as one script in SQL Editor. Do not select or run individual statements. The script creates only synthetic fixtures inside its explicit transaction and ends with `ROLLBACK;`. Expected notices include checks for database-attributed reporter/resolver identities and timestamps, officer ownership, Administrator access, Finance/inactive denial, active-road enforcement, transition/history retention, incident/traffic-condition independence, no direct authenticated table writes, the evidence count limit, and private Storage bucket policies. Treat the SQL test as passed only when execution completes without an error and the transaction reaches its final rollback.

After the run, execute the same precheck again. All five counts must remain zero. If execution reports an error or completion/rollback is unclear, do not rerun the test until this read-only residue check confirms zero; if any count is nonzero, stop and ask the owner to review the records.

The current incident SQL test checks bucket privacy, size/MIME configuration, policy presence, and the database-side image-count limit. It does not upload image bytes or exercise signed-link access. The owner confirms successful Administrator picture attachment and the incident ownership workflows. This review does not independently verify officer evidence upload/retrieval, signed-link authorization, or rejection of invalid images against Storage. Do not create persistent synthetic incidents or evidence in the production-labeled project for further testing.

The incident form submits files through a Next.js Server Action so it can validate image signatures server-side. The project sets both the Server Action body limit and Proxy request-buffer limit to 16 MiB, enough for three 5 MiB files plus multipart overhead; the action still enforces the per-file 5 MiB and per-incident three-image limits before uploading.
