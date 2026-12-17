# Supabase Phase 7 Ticket Workflow Verification

## Authorized target

- Project: Oscar Project
- Project reference: `esghtnxzxsnopsnfsbtl`
- The Supabase CLI labels the environment `production`; the owner authorized this existing Oscar project for development. Confirm the reference before every remote operation.

## Ticket read-functions migration

`supabase/migrations/20261217000100_add_ticket_read_functions.sql` was applied on 17/12/2026 after the authenticated CLI confirmed the project, all eight existing migration versions were synchronized, the ticket read migration was the only pending version, and a dry-run proposed only that migration. The post-apply migration list showed all nine local and remote versions matching.

Read-only catalog verification confirmed `get_active_ticket_violations(text)` and `search_traffic_tickets(text, public.ticket_status, uuid, uuid, uuid, integer, integer)` exist as `SECURITY DEFINER` functions with an empty fixed `search_path`. `authenticated` has EXECUTE; `anon` and `service_role` do not. Existing table RLS policies and grants were unchanged. The functions check the caller's active profile and role on every call and return the fields used for issue options and ticket display.

## Rollback-only SQL permission test

The complete `supabase/tests/ticket_read_functions_check.sql` file was executed through the authenticated Supabase CLI as one file. It exited successfully without SQL errors; assertion blocks completed without raising. The CLI output did not show individual `RAISE NOTICE` messages, so individual PASS notices are not separately claimed.

A subsequent read-only check found zero matching fixture rows in `auth.users`, `public.profiles`, `public.violation_types`, `public.offenders`, `public.vehicles`, `public.roads`, `public.tickets`, and `public.activity_logs`. The ticket reference sequence reported `last_value=3, is_called=true`; PostgreSQL sequence increments are not rolled back. This is consistent with the test issuing one ticket and the previously recorded baseline value of 2. Do not rerun the test without first checking its fixture IDs and unique fixture values.

## Owner live acceptance checklist

The local application is available at `http://localhost:3000`. Use existing authorized role accounts; do not create test users or tickets in the shared database without owner approval.

1. **Administrator — `/tickets/new`:** issue one ticket with a selected vehicle, an explicitly selected offender independent of the vehicle association, active violation, active road, occurrence time and description. Review before issuing. Confirm the generated reference, issuer, issue time, Unpaid status and stored violation/fine snapshots.
2. **Administrator — `/tickets/[ticketId]` and `/tickets/[ticketId]/print`:** inspect ticket fields and print layout. Confirm printing does not create or change a record. Cancel with a reason; confirm confirmation is required and the original ticket remains in history with cancellation details.
3. **Traffic Officer — `/tickets/new`, `/tickets/[ticketId]`:** confirm issuance and read access work, while cancellation is denied, including direct action invocation.
4. **Finance Officer — `/tickets`, `/tickets/[ticketId]`:** confirm search and detail viewing work, while `/tickets/new` and cancellation are denied.
5. **Inactive and unauthenticated users:** confirm protected ticket routes and issue/cancel actions are denied. If no inactive test account is available, record the check as not tested.
6. **Saved-data integration — `/dashboard`, `/vehicles/[vehicleId]`, `/offenders/[offenderId]`:** confirm counts, recent tickets and histories reflect the issued/cancelled records.

Phase 7 remains In Progress until the owner completes the live and visual acceptance checks and formally approves closure. Payment processing, receipts and collected-fine reporting remain Phase 8 work; Phase 8 is Not Started.
