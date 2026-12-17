# Phase 9 Supabase setup and verification

Phase 9 adds database-backed traffic, incident, ticket, payment and audit reports through `20261218000100_reports_and_audit.sql`. The follow-up migration `20261218000200_fix_report_search_ambiguous_profile_id.sql` fixes the ticket and payment search RPC authorization guards by qualifying profile identifiers. Both migrations reuse the existing road, traffic, incident, ticket, payment and activity-log structures; they do not replace existing application records.

## Permissions and report behavior

- Active Administrators and Traffic Officers can query traffic and incident reports, subject to existing incident row-level security.
- Active Administrators, Traffic Officers and Finance Officers can query ticket reports, consistent with the existing ticket-read permissions.
- Active Administrators and Finance Officers can query payment and revenue reports.
- Only active Administrators can query audit history. Ordinary clients cannot read or write the audit table directly; the audit query checks Administrator authorization.
- Report filters are validated server-side, queries use stored records, result lists are paginated, and dates display in Africa/Lagos time.
- Historical traffic reporting may include expired observations; current-condition reporting continues to use the database view that excludes expired reports.
- Payment history counts retained payment records. Collected revenue sums real payment rows for tickets not cancelled; fine snapshots are not reported as collected revenue.
- New audit events omit offender values, incident descriptions and evidence paths, authentication data, and credentials.

## Migration history

The repository contains these twelve versioned SQL migrations in execution order:

1. `20261209000100_create_profiles_and_auth_roles.sql`
2. `20261212000100_create_roads.sql`
3. `20261212000200_create_traffic_reports.sql`
4. `20261213000100_add_traffic_report_freshness.sql`
5. `20261213000200_create_traffic_incidents.sql`
6. `20261214000100_create_offenders_and_vehicles.sql`
7. `20261215000100_create_violation_types.sql`
8. `20261216000100_create_tickets_and_activity_logs.sql`
9. `20261217000100_add_ticket_read_functions.sql`
10. `20261217000200_create_payments_and_receipts.sql`
11. `20261218000100_reports_and_audit.sql`
12. `20261218000200_fix_report_search_ambiguous_profile_id.sql`

The owner-provided Supabase CLI screenshot shows all twelve Local and Remote versions matching on Oscar Project (`esghtnxzxsnopsnfsbtl`, environment label `production`). Both Phase 9 migrations are applied. No migration was reapplied and no remote database operation was performed during Phase 9 closure.

## Rollback-only SQL test

`supabase/tests/reports_and_audit_check.sql` is a complete transaction-wrapped permission test with fixture-collision checks and a final `ROLLBACK`. The owner reports executing the full file using:

```powershell
npx supabase db query --remote=esghtnxzxsnopsnfsbtl --file supabase/tests/reports_and_audit_check.sql
```

The CLI returned to PowerShell without a reported error. Owner-provided pre-test and post-test fixture-residue queries both returned zero rows. The supplied evidence did not include individual assertion notices, a captured exit code, or sequence advancement values, so none are claimed. The test was not rerun during closure.

The owner reports that `traffic_settings.default_validity_minutes` currently equals 30.

## Owner acceptance and closure

The owner visually accepted Administrator traffic, incident, ticket, payment/revenue and audit reports, including filtering for `ticket_cancelled`. Traffic Officers could access traffic, incident and ticket reports but were denied payment and audit access. Finance Officers could access ticket and payment reports but were denied traffic, incident and audit access. Ticket and payment reports worked after the corrective report-search migration.

Phase 9 passed the complete local unit suite, typecheck, lint, production build and Git diff check. Phase 9 is Approved/Complete. Phase 10 remains Not Started and requires separate owner authorization.
