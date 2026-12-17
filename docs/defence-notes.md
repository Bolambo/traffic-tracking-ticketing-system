# Project defence notes

## Suggested presentation structure

1. **Problem and aim:** Explain the need to record officer observations and traffic enforcement/payment information in one role-controlled system.
2. **Scope:** Describe the Enugu MVP and distinguish manual observations from sensor-based or guaranteed live traffic data.
3. **Architecture:** Present the Next.js modular monolith, Supabase Auth/PostgreSQL, database migrations/RLS, Leaflet/OpenStreetMap and Vercel target. See `system-architecture.md`.
4. **Roles and security:** Explain active Administrator, Traffic Officer and Finance Officer permissions, server-side checks, RLS, disabled public signup, server-only service key and append-only audit history.
5. **Traffic reliability:** Explain freshness snapshots, authoritative database timestamps, 75% warning, expiry exclusion and historical retention.
6. **Enforcement integrity:** Explain vehicle/offender registries, normalized unique registrations, explicit offender selection, violation configuration and ticket fine snapshots.
7. **Payments:** Explain full one-time manual payment, atomic payment/status update, unique payment/receipt references and print-ready receipts; state that no payment gateway is used.
8. **Reports and audit:** Explain database-backed filters, historical expired observations, cancelled-ticket revenue exclusion and role-restricted audit viewer.
9. **Testing and evidence:** Present actual unit/type/lint/build results, owner-provided SQL verification and role/visual checks. Distinguish static/unit tests from live database tests.
10. **Limitations and next steps:** Explain approved limitations and that deployment/production smoke checks remain dependent on Vercel access until completed.

## Short oral explanation

Oscar is a modular monolith built with Next.js and Supabase. Supabase Auth identifies the user, while the linked profile supplies an active role. Server pages and actions check authorization, and PostgreSQL RLS/functions independently protect data. Traffic conditions come from timestamped officer reports; the database stores each report's validity and excludes expired reports from current conditions without deleting history. Tickets preserve the applicable fine snapshot. Payment insertion and ticket status update occur atomically. Audit records capture operational events and are protected from ordinary client modification.

## Questions to prepare for

- **Does the map show live traffic speed?** No. It shows saved road coordinates and officer-reported conditions; OpenStreetMap supplies tiles only.
- **Why store validity on each report?** A later settings change must not retroactively alter an earlier observation.
- **How are roles enforced?** Navigation helps usability, but server checks and PostgreSQL RLS/functions are the enforcement boundaries.
- **Why is payment one-time and full?** It follows the approved MVP rule and avoids partial-payment accounting complexity; the database enforces the transition atomically.
- **What happens to expired reports?** They remain available historically but cannot determine the current road condition.
- **Are configured fines official?** Not unless the owner supplies and approves an authoritative schedule; sample values are illustrative.
- **What does not exist?** GPS tracking, speed measurement, ANPR/CCTV, AI detection, payment gateway, SMS, government enforcement integration and native mobile clients.

## Evidence discipline

Quote test counts, migration state, role results and deployment URL only from the current phase record and captured owner evidence. Do not display credentials or identify private test-account details in presentation material. Replace deployment/TLS/production smoke statements only after the owner-authorized Vercel deployment is verified.
