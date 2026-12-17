# Supabase Phase 8 Payments and Receipts

## Authorized project

- Project: Oscar Project
- Reference: `esghtnxzxsnopsnfsbtl`
- URL host: `esghtnxzxsnopsnfsbtl.supabase.co`
- The Supabase CLI labels this project environment `production`. Confirm the reference before any remote operation. Do not switch projects or reset the database.

## Current migration state

The authenticated CLI preflight on 17/12/2026 confirmed that project listing resolved Oscar Project with reference `esghtnxzxsnopsnfsbtl`, and the local link matched. All nine previously applied local migration versions matched the remote history. The sole pending migration was:

`20261217000200_create_payments_and_receipts.sql`

Read-only catalog preflight found no conflicting `public.payments` table, `public.payment_method` type, payment/receipt sequences, or payment routines. The CLI dry-run proposed only the pending Phase 8 migration.

The owner approved applying this exact migration. The first normal `db push` attempt returned `HostMutationConsentRequiredError` because the CLI runs in agent mode and could not show its confirmation prompt; it stated that nothing changed. With the owner's approval, the CLI applied only `20261217000200_create_payments_and_receipts.sql` using `npx supabase db push --yes --remote=esghtnxzxsnopsnfsbtl --skip-vault`. The `--skip-vault` option prevented Vault changes. The post-apply `supabase migration list --remote=esghtnxzxsnopsnfsbtl` shows all ten local and remote migration versions matching.

Read-only post-apply verification confirmed `public.payments`, enum labels `bank_transfer`, `pos`, `cash`, `other`, unique payment/receipt/ticket indexes, paid-at and recorder indexes, the immutable-payment trigger, enabled RLS and its active Administrator/Finance SELECT policy. Authenticated has table SELECT but no direct INSERT/UPDATE/DELETE; anon and service_role lack SELECT. The payment functions exist; `record_ticket_payment` is SECURITY DEFINER with an empty pinned search path, and only authenticated has EXECUTE (not anon or service_role). The `tickets_protect_integrity` trigger remains present; authenticated clients cannot directly UPDATE tickets.

## Migration procedure after authorization

Reconfirm the project identity and migration list immediately before applying. Require the dry-run to contain only `20261217000200_create_payments_and_receipts.sql`. Do not run `db reset`, do not apply other versions, and do not paste credentials or tokens into chat. If the linked project, migration list, dry-run, or catalog state differs from the record above, stop.

The migration creates immutable manual payments with exact `numeric(12,2)` amounts, generated unique payment and receipt references, active Administrator/Finance authorization, one payment per ticket, and a database function that inserts the payment, changes the ticket from Unpaid to Paid, and writes its activity event within the same transaction. It does not integrate a payment gateway. A payment against a cancelled or already-paid ticket, or an amount different from the stored fine snapshot, is rejected. Payment history is retained; collected totals omit payments whose tickets are later cancelled.

## Rollback-only database test

After the migration is applied, first run a read-only fixture precheck. All counts below must be zero before running the test:

```sql
select
  (select count(*) from auth.users where id in (
    '75000000-0000-4000-8000-000000000001', '75000000-0000-4000-8000-000000000002',
    '75000000-0000-4000-8000-000000000003', '75000000-0000-4000-8000-000000000004'
  ) or lower(email) in (
    'phase8-payment-admin@example.test', 'phase8-payment-finance@example.test',
    'phase8-payment-officer@example.test', 'phase8-payment-inactive@example.test'
  )) as auth_fixture_rows,
  (select count(*) from public.violation_types where lower(name) = 'phase 8 payment test violation') as violation_fixture_rows,
  (select count(*) from public.offenders where lower(full_name) = 'phase 8 payment test offender' or driver_license_number = 'P8-PAY-DRIVER') as offender_fixture_rows,
  (select count(*) from public.vehicles where registration_number = 'P8PAY001') as vehicle_fixture_rows;
```

If any count is nonzero, stop and inspect; do not delete records. Execute the complete `supabase/tests/payment_permissions_check.sql` in one run so its transaction reaches its final `ROLLBACK`. Do not select or execute individual sections. The file raises an exception when an assertion fails and emits PASS notices for its checks. PostgreSQL sequences are not transactional; report any sequence advancement separately.

The first full execution returned SQLSTATE `42883` because PostgreSQL's `enumlabel` has type `name`, while the test compared its `name[]` aggregate to `text[]`. A read-only residue check afterwards found zero fixture rows. The test was corrected to cast `enumlabel::text`; a fresh precheck again returned zero and the corrected complete file then exited 0. The CLI did not surface `RAISE NOTICE` output, so individual notice text is not captured. A post-run read-only check returned zero fixture rows for Auth users, profiles, violation categories, offenders, vehicles, tickets, payments and payment activity.

The test ran twice and each run issued three tickets and recorded two payments before the rollback; sequence increments survive rollback. Current observed values were `ticket_reference_sequence=11`, `payment_reference_sequence=4`, and `receipt_reference_sequence=4`. The ticket-sequence baseline was not captured, so only the six values consumed by the two test runs are attributable to this test; four payment and four receipt reference values were consumed.

## Owner-confirmed application acceptance — 17/12/2026

The owner inspected the application and approved Phase 8 progression:

- **Administrator:** payment history and full payment recording were accessible. A payment was recorded, its ticket changed from Unpaid to Paid, payment details/history displayed, and the complete receipt rendered and printed without application navigation in the print preview.
- **Finance Officer:** payment history, existing payment details/receipt, full-payment workflow and unpaid-ticket search were accessible. No additional payment was submitted during this inspection.
- **Traffic Officer:** ticket directory showed Paid and Cancelled statuses; direct access to `/payments` was denied.

The complete rollback-only database test separately exercised Administrator, Finance Officer, Traffic Officer, inactive and anonymous permissions. It exited 0 after correcting the test's enum-label cast; fixture residue checks returned zero. The CLI did not expose individual PASS notices. Sequence advancement from the two rollback-only runs is recorded above.

Phase 8 is Approved/Complete following the owner inspection and passing checks. Phase 9 remains Not Started. No online payment gateway or external financial service was introduced.
