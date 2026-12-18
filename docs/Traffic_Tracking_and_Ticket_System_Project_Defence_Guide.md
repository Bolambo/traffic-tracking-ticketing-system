# Traffic Tracking and Ticket System

## Academic Project Defence Guide

**Demonstration location:** Enugu, Enugu State, Nigeria
**Prepared:** 18 December 2026
**Governing baseline:** Approved Implementation Roadmap v1.0

Use this guide to explain the system as built. Keep the distinction between owner-confirmed workflows, automated checks and unavailable production checks clear. Do not invent road conditions, fines, records or test outcomes.

## 1. Elevator pitch

Traffic Tracking and Ticket System is a role-controlled web application that combines officer-submitted traffic observations and incident records with vehicle/offender registries, electronic tickets, manual payments, receipts, reports and audit history. PostgreSQL and Supabase Auth provide persistent data and security controls. The system displays the latest valid officer observation; it does not measure traffic automatically.

## 2. Background and problem

Traffic records and enforcement workflows can be fragmented across separate manual processes. A shared application can improve traceability, current-condition visibility and access control. This project demonstrates those workflows for Enugu using real database records and explicit operating roles. It does not claim to replace official enforcement processes or provide verified live traffic sensors.

## 3. Aim, objectives, scope and significance

### Aim

Build a practical traffic administration MVP that links road monitoring, operational incident reporting and ticket/payment records under one audited, role-controlled application.

### Objectives

- Maintain road locations and display them on a map.
- Capture officer observations with trusted timestamps and expiry.
- Preserve traffic and incident history.
- Maintain searchable vehicle and offender records.
- Configure violations, issue auditable tickets and print them.
- Record full one-time manual payments and generate receipts.
- Provide role-aware reports and protected audit history.

### Scope

The approved scope includes authentication, road and traffic modules, freshness, incidents, registry, violations, ticketing, payment, reporting, audit and responsive web presentation. It excludes automatic vehicle tracking, traffic measurement, a payment gateway and government enforcement-system integration.

### Significance

The application demonstrates how relational integrity, database authorization and small role-specific workflows can connect operational and financial records while preserving history.

## 4. Architecture and technology choices

| Concern | Implementation |
|---|---|
| Web application | Next.js App Router modular monolith |
| Language and UI | TypeScript, Tailwind CSS and reusable React components |
| Authentication | Supabase Auth, server-rendered session handling |
| Data | Supabase PostgreSQL, ordered SQL migrations, RLS and RPCs |
| Mapping | Leaflet rendering with OpenStreetMap tiles and attribution |
| Deployment and source control | Existing Vercel deployment connected to GitHub `main` per owner-provided configuration |

The browser requests application pages. Next.js performs server-side role checks and data operations. PostgreSQL enforces data policies and business integrity. The map places saved road coordinates over tiles. The database is the authority for data and timestamps.

```text
User browser --> Next.js modular monolith --> Supabase Auth
                       |                   --> PostgreSQL + RLS/RPC
                       +--> Leaflet map --> OpenStreetMap tiles
GitHub main --------------------------------> Vercel
```

## 5. User roles

### Administrator

Manages accounts, roads, traffic settings, incidents, all vehicle/offender records, violations, reports and audit. May issue and cancel tickets (cancellation requires a reason), and view/record payments.

### Traffic Officer

Views active roads and submits observations; creates incidents and resolves own; searches/creates vehicle/offender records and updates own-created records; views and issues tickets; accesses allowed traffic, incident and ticket reports. Cannot manage users/fines, cancel tickets, access payments or audit.

### Finance Officer

Views tickets, views and records full payments, prints receipts, and accesses permitted ticket/payment reports. No direct access to road/incident/registry/violation management, ticket issuance/cancellation or audit.

All protected use requires an authenticated active account. Role-aware menus are not the security boundary: server routes/actions and RLS/RPCs enforce access.

## 6. Major modules

1. **Authentication and accounts:** administrator-managed invitation, login/logout, profile and activation checks; public signup is disabled.
2. **Dashboard:** database-backed road condition/freshness, incident, ticket/payment summary and recent activity, with honest empty or unavailable states.
3. **Road management and map:** administrator-maintained roads and coordinates; map markers show saved locations; list remains available if tiles fail.
4. **Traffic reports and freshness:** officer observations have database time and per-report validity; 75% threshold warns; expired observations are excluded from current condition but retained historically.
5. **Incidents:** active/resolved records, permitted ownership, history and optional private evidence images; incidents do not change road-condition calculation.
6. **Vehicle/offender registry:** searchable records, optional association, normalized unique registrations and role-based update ownership.
7. **Violations:** administrator-maintained categories and configured fine values; values are not asserted to be official.
8. **Tickets:** explicit offender selection, server-generated immutable reference, fine snapshot, issuer/time and restricted cancellation with audit.
9. **Payments/receipts:** full one-time manual payment per ticket, atomic Paid transition and printable receipt.
10. **Reports/audit:** database-backed filtered traffic, incident, ticket and payment reporting; protected administrator audit viewer.

## 7. Important database and security concepts

- **Relational integrity:** UUID primary keys, foreign keys, unique/check constraints and indexes preserve valid references and values.
- **RLS:** PostgreSQL Row Level Security evaluates the session role/profile for direct table access.
- **Trusted RPCs:** ticket issue/cancel and payment flows use database functions to derive identity/time, validate data and protect atomic operations.
- **Snapshots:** ticket fine values preserve the applicable amount at issue; traffic validity is stored on each report so later settings changes do not rewrite history.
- **Freshness:** the database clock determines the 75% warning and expiry. The dashboard timer only requests refreshed server data.
- **Append-only history:** ticket/payment and audit protections prevent ordinary client mutation or deletion where approved.
- **Secrets:** the service-role key is server-only. Local and hosted secret values are excluded from source control.

## 8. Key workflows to explain

### Traffic

Officer chooses an active road, submits condition and optional note; database assigns identity and time. The latest unexpired report supplies current condition. No valid report means Unknown. Expired entries remain in historical reporting.

### Incident

Authorized user selects a road/type, enters description and optional permitted images. Authorized owner or Administrator resolves with details. Resolved incidents remain history and do not directly modify road conditions.

### Ticket

Officer or Administrator selects vehicle, explicitly selects offender, selects active violation and submits. Database assigns reference, actor, issue time and fine snapshot; the status starts Unpaid. Only Administrator can cancel with a reason.

### Payment

Administrator or Finance Officer finds an unpaid ticket, confirms its full amount and selects a manual method. A database operation inserts the unique payment and updates status to Paid in one transaction. A receipt follows. No gateway is integrated.

## 9. Suggested demonstration preparation

- Use only owner-approved accounts and clearly marked synthetic demo records.
- Confirm the environment, account roles, active status and any data needed before presenting.
- Verify a road has known coordinates, a violation is configured, and the demonstration data is safe for the target environment.
- Do not create a real payment merely to prepare a presentation.
- If no suitable records exist, demonstrate the honest empty state and explain the missing prerequisite.
- Avoid showing account credentials, tokens, keys, personal data or secret provider settings.
- Bring the technical/user manual and this guide; explain which checks were owner-confirmed versus rerun locally.

## 10. Recommended demonstration sequence

1. Open `/login`, sign in using an approved Administrator account and identify the role shown.
2. Open `/dashboard`; show the traffic-first layout and distinguish saved data from empty/unavailable data.
3. Show `/roads` and the map. Explain that OpenStreetMap supplies tiles and saved coordinates, not live traffic speeds. Show the list fallback if tiles are unavailable.
4. Sign in as a Traffic Officer. Open a road, submit an owner-approved demo observation with an optional note, then show its condition and freshness.
5. Explain the Becoming outdated and expiry rules. Use only approved demo data; show historical retention where suitable data exists.
6. Show an authorized incident, its ownership/status and resolution history without implying that it changes road condition.
7. Search a vehicle/offender record and explain registration normalization and role update limits.
8. Show an approved violation value and state whether it is illustrative or authoritative.
9. Issue a demo ticket only in an owner-designated safe dataset. Select offender explicitly; show immutable reference, fine snapshot and Unpaid status.
10. Show ticket detail and the print-only view.
11. If the owner approves a safe demo payment, switch to Finance Officer, record exactly one full payment for the designated demo ticket, and show its receipt. Do not use an operational ticket.
12. As Administrator, show relevant reports and audit events, then demonstrate direct role restrictions using approved test accounts.

If a prerequisite is missing, do not fabricate a record or condition to fill the gap. Explain the limitation.

## 11. Defence questions and suggested answers

### 1. What does the application do?

It combines manual road observations and incident records with vehicle/offender, violation, ticket and manual-payment workflows, reports and audit, all under role-based access.

### 2. Why is the map not a live traffic feed?

OpenStreetMap supplies map tiles and place context. The system’s traffic condition comes from valid reports submitted by authorized officers; it does not measure speed or congestion automatically.

### 3. Why use a modular monolith?

The approved MVP has one application and one main database. A modular monolith keeps business areas separated while avoiding the deployment and operational cost of multiple services.

### 4. Why Next.js App Router?

It supports server-rendered pages and server-side actions in the same TypeScript application, which suits role-checked data workflows without a separate backend service.

### 5. What does Supabase provide?

Supabase provides PostgreSQL and Auth. The application uses database RLS, functions and version-controlled migrations for data protection and integrity.

### 6. How are user roles represented?

An Auth identity is associated with an application profile containing a role and active state. Protected server code and database policies check the current user/profile.

### 7. Is hiding a navigation item enough to protect a page?

No. Navigation is for usability. Server routes, Server Actions and database RLS/RPC authorization independently enforce access.

### 8. What happens to an inactive account?

Inactive profiles are denied protected access; login/session logic rejects or signs out inactive users. Database policies also require active access for protected operations.

### 9. Is public registration available?

No. Account creation is controlled by Administrators through invitations. Public signup remains disabled.

### 10. How is a road’s current condition selected?

The latest report that has not expired determines current condition. Reports are not averaged. If no valid report remains, the road is Unknown.

### 11. How does freshness work?

Each traffic report has a validity snapshot and server-calculated expiry. The report becomes Becoming outdated at 75% elapsed and is expired when database time reaches its expiry. Expired reports remain historical.

### 12. Why snapshot report validity?

A later administrator setting change should control future reports without changing how long an earlier observation was valid.

### 13. Does the browser decide expiry?

No. PostgreSQL timestamps are authoritative. The browser timer only asks Next.js to refresh near the next transition so the server can recalculate.

### 14. Do incidents automatically change traffic condition?

No. Incidents are separate operational records. A road condition changes only through a valid traffic observation according to the condition query.

### 15. How is incident ownership enforced?

Traffic Officers may create incidents and manage/resolve those they reported under the approved policy. Administrators can manage all; Finance Officers have no incident access. Server checks and database policies enforce this.

### 16. How is incident evidence protected?

Evidence uses a private Supabase Storage bucket and authorized access; only JPEG, PNG and WebP are accepted, with a 5 MB per-image and three-image-per-incident limit.

### 17. Why normalize vehicle registrations?

Uppercasing and removing whitespace makes case/spacing variants canonical while preserving punctuation. PostgreSQL uniqueness prevents concurrent duplicate canonical values.

### 18. Does a vehicle’s linked offender automatically appear on a ticket?

No. The ticket issue workflow requires the offender to be explicitly selected. The vehicle association is a convenience for registry records, not an implicit legal subject selection.

### 19. Why keep a fine snapshot on the ticket?

If an administrator later changes a configured fine amount, the historical ticket must still show the amount that applied when issued.

### 20. How are ticket references generated?

The approved reference pattern is `OSCAR-YYYYMMDD-N`, using the UTC issue date and a global PostgreSQL sequence. References are unique and immutable; gaps can occur because sequences are not rolled back.

### 21. Who can issue and cancel tickets?

Active Administrators and Traffic Officers can issue. Only Administrators can cancel, and cancellation requires a reason and produces audit history. Finance Officers can view but cannot issue or cancel.

### 22. How is payment integrity protected?

The MVP allows one full manual payment for a ticket. A database function checks the ticket state and amount and inserts the payment while changing the ticket to Paid in the same transaction.

### 23. Is there an online payment gateway?

No. Payments are recorded manually using the approved methods. No gateway, partial payment or automatic bank reconciliation is implemented.

### 24. Why have a separate receipt reference?

The payment and receipt have distinct generated identifiers so staff can retrieve and print the payment record. Database uniqueness protects generated references.

### 25. How are cancelled tickets treated in revenue reporting?

Collected revenue is based on recorded payments and excludes tickets that are cancelled, according to the report function. Payment history still reflects actual payment rows.

### 26. What is RLS?

Row Level Security is PostgreSQL’s row-level authorization mechanism. Policies evaluate the authenticated database role and profile to limit which records a session can read or change.

### 27. Why use database RPCs for sensitive operations?

The database can validate current role/state, derive actor identity and timestamps, apply constraints and make multi-step operations atomic. A browser-supplied identity is not trusted.

### 28. How is audit history protected?

Database triggers/functions capture approved events and ordinary client roles cannot edit or delete those audit rows. The audit viewer is Administrator-only.

### 29. How are database changes deployed?

Schema changes are ordered, version-controlled SQL migrations. The target project and migration history are checked before an authorized dry-run and application. Historical migrations are not casually rewritten or rerun.

### 30. What automated test evidence exists?

The application uses Node’s built-in test runner plus TypeScript, lint and production build checks. Database permission scripts are separate rollback-only tests. A local unit suite does not prove production authorization by itself.

### 31. What was the Phase 9 database test result?

Owner-provided evidence says the complete rollback-only SQL file was submitted through the authenticated CLI and returned without a reported error; pre/post fixture checks returned zero rows. Individual SQL PASS notices were not captured, so I do not claim separate assertion output.

### 32. What is verified for deployment?

The owner-provided configuration identifies the existing Vercel application URL and reports its GitHub integration. The current repository record also identifies that this execution could not independently access the hosted page for authenticated role smoke tests; I distinguish that limitation from local checks and owner confirmation.

### 33. How are secrets handled?

Environment templates contain names and placeholders only. Local secrets remain in ignored `.env.local`, hosted values are managed in secure provider settings and the service-role key is used only in server-side code.

### 34. What personal information is stored?

Offender full name is required; phone, address, driver’s licence and necessary notes are optional. Collection should be limited to what the approved operational workflow needs.

### 35. Are configured fines official government penalties?

Not by default. Fine values are configurable and may be illustrative. They should be described as official only if an authoritative schedule is supplied and approved.

### 36. What are the main limitations?

No automatic speed/traffic detection, vehicle GPS tracking, ANPR/CCTV, AI traffic detection, guaranteed live traffic API, online payment gateway, SMS service, native mobile app or government enforcement integration exists.

### 37. What does Unknown mean?

Unknown means the database has no valid, unexpired observation for the road. It is not the same as zero traffic.

### 38. How should demo data be presented?

Synthetic records must be clearly labelled and used only in an owner-approved demonstration environment. They must never be presented as verified Enugu conditions.

### 39. Why keep cancelled tickets and resolved incidents?

They are operational history and support traceability. The approved workflows preserve these records rather than silently deleting them.

### 40. What remains before Phase 10 can close?

The owner has supplied desktop/mobile visual acceptance. The current phase record still identifies independently verified hosted-page access and authenticated production role/workflow smoke results as outstanding, along with formal phase closure. I would present those limits accurately rather than claim unverified completion.

## 12. Closing statement

Traffic Tracking and Ticket System demonstrates an integrated, role-controlled traffic administration workflow for Enugu. Its traffic conditions come from authorized officer observations, its ticket and payment operations protect historical and financial integrity, and its reports and audit features support traceability. The application’s limits are deliberate and should be stated clearly: it is not an automatic live-traffic sensor or online payment platform.

## 13. References for project study

- Approved `docs/implementation-roadmap.md` Version 1.0.
- `docs/project-charter.md`, `docs/engineering-standard.md`, `docs/decision-log.md` and `docs/phase-status.md`.
- `docs/system-architecture.md`, `docs/security-and-permissions.md`, `docs/user-guide.md`, `docs/deployment-guide.md`, `docs/known-limitations.md` and `docs/academic-demonstration.md`.
- Version-controlled SQL in `supabase/migrations/` and permission scripts in `supabase/tests/`.

\n
