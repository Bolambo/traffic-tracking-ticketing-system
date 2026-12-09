# Traffic Tracking and Ticketing Implementation System
## Governing Implementation Roadmap — Version 1.0

**Project type:** Academic demonstration / minimum viable product (MVP)  
**Demonstration city:** Enugu, Enugu State, Nigeria  
**Target delivery:** Two days  
**Currency:** Nigerian Naira (NGN / ₦)  
**Timezone:** Africa/Lagos  
**Date display:** DD/MM/YYYY  
**Language:** English  
**Deployment:** Local development and online deployment  
**Architecture:** Modular monolith  
**Status:** Approved governing baseline

---

## 1. Governance and change control

This document is the single governing implementation specification. It defines the approved scope, stack, architecture, business modules, data responsibilities, phase sequence, acceptance criteria, testing and deployment expectations.

The project owner controls scope, architecture approval, phase progression and acceptance. Codex is the implementation agent and must execute approved instructions rather than independently redefining the project.

Mandatory rules:

1. Follow the ten phases in the order defined below.
2. Do not skip, combine, reorder or start a future phase without explicit owner approval.
3. A phase is not complete until its acceptance criteria are met, relevant tests pass, the owner has inspected the working result and explicitly approved it.
4. Record material decisions and approved deviations in `docs/decision-log.md`.
5. Record implementation progress and evidence in `docs/phase-status.md`.
6. Database changes must use version-controlled migrations.
7. Do not add unapproved features, dependencies, technologies or external services.
8. Do not fabricate data, live traffic observations, official fines, test results or integrations.
9. Preserve working functionality; avoid unnecessary rewrites.
10. Report blockers honestly and propose the smallest solution that remains within scope.

Required development cycle:

**Plan → Implement a small increment → Run → Inspect → Test → Owner approval → Continue**

The local application should remain available at `http://localhost:3000` whenever applicable. After each meaningful feature, provide the owner with the URL, what to inspect, how to test it and the actual test results. Do not postpone all visual review until the end.

## 2. Project objectives

### 2.1 Traffic tracking and monitoring

Provide a centralised view of monitored roads, traffic movement conditions, congestion observations and traffic incidents. Officers submit manual observations whenever they observe a meaningful change.

The system will:

- Maintain monitored roads and junctions.
- Show monitored locations on a map.
- Accept officer-submitted traffic-condition reports.
- Record traffic incidents.
- Calculate each road's current reported condition from valid observations.
- Exclude expired reports from current-condition calculations.
- Preserve expired reports for historical analysis.
- Identify congestion hotspots from recorded observations.
- Display observation age and freshness.
- Show **Unknown** when there is no valid current observation.

This is officer-observation-based traffic monitoring. It is not GPS tracking of individual vehicles, automatic speed measurement or sensor-based real-time traffic detection.

### 2.2 Traffic ticketing and enforcement records

Provide vehicle and offender records, configurable violation categories and fines, electronic ticket issuance, printable tickets, manual payment recording, printable receipts and administrative reports.

### 2.3 Administration

Provide user and role management, road management, traffic settings, violation configuration, ticket administration, payment visibility, reports and activity auditing.

## 3. Approved technology stack and architecture

| Layer | Approved choice |
|---|---|
| Application | Next.js App Router |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Map data | OpenStreetMap |
| Map rendering | Leaflet / compatible React Leaflet integration |
| Hosting | Vercel |
| Source control | Git and GitHub |
| Architecture | Modular monolith |

The application is one Next.js project with clearly separated business modules and one primary Supabase PostgreSQL database.

The MVP must not depend on a separate Python backend, microservices, Docker, Redis, paid traffic APIs, paid mapping subscriptions, payment gateways, paid SMS services, CCTV, automatic number plate recognition, vehicle telemetry, vehicle GPS tracking or AI traffic detection.

OpenStreetMap provides road/map data, not guaranteed live traffic speeds or congestion. Do not describe the map as a live traffic-data provider. A free third-party traffic feed may only be considered through an explicit scope decision after verifying real coverage, terms and reliability for Enugu; the MVP must not depend on it.

## 4. Demonstration geography and data

Demonstration city: **Enugu, Enugu State, Nigeria**.

Candidate demonstration areas/roads:

- Ogui Road.
- New Haven.
- Abakpa.
- Independence Layout.
- Agbani Road.
- Enugu–Port Harcourt Expressway.

These are candidates, not verified road-segment records. Validate the actual road names, segments and map coordinates before adding them.

Demonstration data must be marked as demo/sample data and distinguishable from genuine officer-submitted reports. Never present invented conditions as verified real-world observations.

## 5. User roles and access

### Administrator

- Create, invite, deactivate and manage accounts.
- Assign roles.
- Manage monitored roads and locations.
- Configure traffic-report validity.
- Manage violations and fine schedules.
- View tickets, payments, operational reports and audit logs.
- Cancel tickets with a mandatory reason.
- Manage approved system settings.

### Traffic Officer

- Register vehicles and offenders.
- Search vehicle and offender records.
- Submit traffic-condition reports.
- Report and update incidents within permitted workflow.
- Issue and print tickets.
- View relevant records and their own issued tickets.

Cannot record payments, cancel tickets, change fines, assign privileged roles or alter audit records.

### Finance Officer

- Search and view tickets.
- Record payments.
- Generate and print receipts.
- View payment history and outstanding fines.
- Generate financial reports.

Cannot issue or cancel tickets, change fine schedules or alter traffic submissions and audit records.

### Access control

Public registration is disabled. Administrators control account creation. Enforce permissions on the server and through PostgreSQL RLS. Never trust browser-supplied roles or expose the Supabase service-role key in client code.

## 6. Functional modules and requirements

### Module 1 — Authentication and user management

Implement login, logout, authenticated sessions, user profiles, administrator-controlled account creation, activation/deactivation, role assignment and role-aware navigation. Deactivated accounts must lose access. Protected routes and server operations must reject unauthorised access.

### Module 2 — Road and junction management

Administrators can create, search, edit, activate and deactivate monitored road/location records. Store a unique identifier, road name, area, description, road type where useful and validated map coordinates or geometry. Roads are shared references for traffic reports, incidents and ticket locations. Officers must select an existing active road for operational reports.

### Module 3 — Main traffic monitoring dashboard

Traffic monitoring is the primary dashboard view. Display:

- Total monitored roads.
- Free-flowing, moderate, heavy and blocked roads.
- Roads with expired or unknown conditions.
- Active incidents.
- Latest traffic report and last data update.
- Map and road-condition list.
- Recent observations.
- Ticket totals, paid/unpaid counts, fines collected and recent tickets/payments alongside traffic information.

All operational figures must come from database queries. Provide meaningful empty states; no hardcoded statistics.

### Module 4 — Traffic condition reporting

Traffic Officers submit reports whenever they observe a meaningful road-condition change.

Required report data:

- Road/location.
- Condition: Free-flowing, Moderate, Heavy or Blocked.
- Observation time where relevant.
- Server-generated submission timestamp.
- Reporting officer.
- Description/optional note.
- Demo/source marker where applicable.

The server generates the authoritative submission timestamp. Do not allow officers to alter it.

For the MVP, the most recent **valid** report for a road determines its current condition. Do not average conflicting categorical observations. If no valid report exists, current condition is **Unknown**. Show the latest observation time, reporting source and age.

### Module 5 — Traffic freshness and expiry engine

This mechanism is mandatory for data reliability.

- Record a server-generated `submitted_at` timestamp for each report.
- Store the validity period assigned to that report and its calculated `expires_at`.
- Make the default validity period configurable by an administrator. Initial demonstration default: 30 minutes.
- The initial “Becoming outdated” threshold is 75% of the validity period elapsed.
- Statuses: **Fresh**, **Becoming outdated**, **Expired**, and **Unknown**.
- At expiry, exclude the report from current-condition calculations.
- Preserve expired reports and all original metadata for historical analysis.
- A new report updates the current condition immediately.
- Do not rely only on new submissions to discover expiry. Recalculate status from authoritative database timestamps whenever current data is requested and refresh an open dashboard when an observation crosses its expiry boundary.
- A change to the configured validity period applies to future reports by default. Existing report validity is preserved unless an explicitly approved recalculation is implemented.

Historical reporting may include expired reports. Current-condition reporting may not. If no valid report remains, display Unknown rather than retaining a misleading old observation.

### Module 6 — Traffic incident management

Support Accident, Vehicle Breakdown, Road Obstruction, Road Closure and Other Traffic Disruption. Capture road/location, description, reporting officer, server timestamp, status, optional evidence and resolution details. Statuses include Active and Resolved; cancellation is restricted and audited where used. Preserve resolved incidents historically. An incident does not automatically mean the road is Blocked; traffic-condition reports remain separate observations.

### Module 7 — Vehicle management

Capture registration number, vehicle type, make, model, colour, offender association and optional notes. Support create, update, search and detail views, including previous tickets. Normalise registration numbers for duplicate checking so case or spacing differences do not create duplicates.

### Module 8 — Offender management

Capture full name, phone, address and driver's licence number where available, plus necessary notes. Support registration, search, updates and association with vehicles/tickets. Do not require unnecessary personal information.

### Module 9 — Violation and fine management

Administrators manage violation name, description, fine amount in NGN and active/inactive status. Sample categories include driving against traffic, illegal parking, disobeying traffic signals, driving without a valid licence, obstruction and missing required vehicle documents. Sample fines are **illustrative only**, never presented as official Nigerian government penalties. Each issued ticket stores a fine-amount snapshot so later schedule changes do not alter historical tickets.

### Module 10 — Electronic ticket issuance

Officer workflow:

1. Open Issue New Ticket.
2. Search vehicle registration.
3. Retrieve an existing vehicle or register a new one.
4. Select or register the offender.
5. Select violation category.
6. Retrieve the configured fine.
7. Select violation location/road.
8. Record violation date/time and description.
9. Review and submit.
10. Generate a unique ticket reference.
11. Save the ticket and audit event.
12. Display and print the ticket.

A ticket stores reference, vehicle, offender, violation, fine snapshot, location, violation time, issuing officer, notes, status and timestamps. New tickets start as **Unpaid**. Statuses are Unpaid, Paid and Cancelled. Only an Administrator can cancel a ticket; cancellation requires a reason and audit record. Tickets must not be silently deleted.

Printable ticket includes agency/system identity, ticket reference, vehicle registration, offender details, violation, fine, location, date/time, issuing officer, payment status/instructions and appropriate demonstration disclaimer.

### Module 11 — Payment management

Payments are recorded manually; no payment gateway is included.

Workflow: Finance Officer searches ticket, verifies it, enters payment details, server validates it, the database records payment and updates ticket to Paid atomically, and a receipt is generated.

Payment methods: Bank Transfer, POS, Cash and Other.

Capture unique payment and receipt references, ticket, amount, method, optional transaction reference, finance officer and payment timestamp.

MVP rule: one full payment per ticket. Prevent duplicate payments, payment of cancelled or already-paid tickets, and amounts that differ from the outstanding ticket fine. Payment insertion and ticket status update must be performed in one PostgreSQL transaction/database operation. A failed operation must not leave inconsistent payment and ticket records.

Printable receipt includes receipt reference, ticket reference, vehicle, offender, amount, method, timestamp and finance officer.

### Module 12 — Reports and analytics

Traffic: current conditions, reports by road/date, expired reports, incidents, frequently congested locations and historical patterns.

Ticketing: total tickets, violation category, officer, location, date, paid, unpaid and cancelled.

Finance: fines issued, amount collected, outstanding fines, payment history, revenue by date and method.

Provide useful date, officer, violation and status filters. Figures must come from the database. Cancelled tickets must not be counted as collected revenue.

### Module 13 — Activity logs and audit trail

Log account creation/deactivation, role changes, vehicle/offender registration and updates, traffic reports, incident creation/resolution, ticket issuance/cancellation, payments, violation changes and system-setting changes.

Each record should include actor, action, entity type, entity identifier, timestamp and relevant contextual details. Ordinary users must not edit or delete audit records.

## 7. Approved database design

Use Supabase PostgreSQL with migrations. The initial approved entities are:

1. `profiles`: Auth user ID, name, email, phone, role, active flag, timestamps.
2. `roads`: name, area, description, road type, map coordinates/geometry, active flag, timestamps.
3. `traffic_reports`: road, officer, condition, description, observed time, server submission time, validity minutes, expiry time, source/demo marker, creation time.
4. `traffic_incidents`: road, reporter, incident type, description, status, report/resolution times, resolution notes, demo marker, timestamps.
5. `offenders`: name, phone, address, optional licence number, timestamps.
6. `vehicles`: normalised registration number, type, make, model, colour, optional offender link, notes, timestamps.
7. `violation_types`: name, description, fine amount, active flag, timestamps.
8. `tickets`: unique reference, vehicle, offender, violation, fine snapshot, location/road, description, issuer, issued time, status, cancellation reason/actor/time, timestamps.
9. `payments`: unique payment reference, unique receipt reference, ticket, amount, method, optional transaction reference, recorder, paid time, creation time. Enforce one payment per ticket for this MVP.
10. `activity_logs`: actor, action, entity type/id, details, timestamp.
11. `system_settings`: key, value, description, updater and timestamp.

Use appropriate primary/foreign keys, unique constraints, check constraints, not-null requirements and indexes. Enforce registration normalisation/uniqueness, references, valid states and non-negative/valid money amounts. Use a fine snapshot on tickets. Avoid duplicating derived data or creating unnecessary tables. A separate traffic-condition snapshot table is not required for the MVP; derive current condition from the latest valid report.

Implementation note: create referenced tables in dependency order (for example, `offenders` before `vehicles` if vehicles carry an offender foreign key). Resolve the vehicle/offender association deliberately without introducing a circular migration dependency. Any final relationship detail must be documented in the database design before its migration is applied.

## 8. Application structure and maintainability

Use a business-module-oriented structure. The following is the approved starting point; small justified refinements may be documented during Phase 1 without changing the architecture.

```text
traffic-tracking-ticketing-system/
├── AGENTS.md
├── src/
│   ├── app/
│   │   ├── (auth)/login/
│   │   ├── (dashboard)/
│   │   │   ├── dashboard/ roads/ traffic/ incidents/
│   │   │   ├── vehicles/ offenders/ violations/ tickets/
│   │   │   ├── payments/ reports/ users/ settings/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/ layout/ shared/
│   ├── modules/
│   │   ├── auth/ dashboard/ roads/ traffic/ incidents/
│   │   ├── vehicles/ offenders/ violations/ tickets/
│   │   ├── payments/ reports/ users/ audit/
│   ├── lib/
│   │   ├── supabase/ auth/ validation/ database/ utils/
│   ├── config/
│   └── types/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── public/
├── tests/
│   ├── unit/ integration/ e2e/
├── docs/
├── .env.example
├── .gitignore
├── README.md
├── package.json
└── tsconfig.json
```

Components should be small and reusable; business rules belong in module/service logic rather than presentation components. Separate UI, validation, data access and domain logic. Use explicit TypeScript types, descriptive names and shared validation. Avoid oversized files, duplicated rules, circular dependencies and speculative abstractions. Follow `docs/engineering-standard.md`.

## 9. User interface and map

Use a professional government-agency dashboard style: clear navigation, consistent typography and spacing, readable tables, accessible forms, useful status indicators, responsive layouts and clear success/error/empty states.

Traffic monitoring is the primary dashboard area. Suggested order: navigation/header, traffic summary, main map, road-condition list, incidents, ticketing statistics and recent tickets/payments.

Use OpenStreetMap with appropriate attribution and a compatible Leaflet implementation. Show saved monitored locations and database-derived conditions. Use distinct visual states for Free-flowing, Moderate, Heavy, Blocked and Unknown. Provide a road list/table fallback if tiles fail. Map availability must not determine whether traffic records can be viewed.

## 10. Ten implementation phases

Each phase proceeds through small increments and visual checkpoints. Codex must stop at the phase checkpoint until the owner approves progression.

### Phase 1 — Project foundation and environment

Tasks: initialise Next.js App Router; configure TypeScript and Tailwind; establish approved project structure; install only necessary packages; initialise Git; connect repository; prepare `.env.example`; prepare Supabase connection placeholders; document setup; run the local application.

Deliverables: running starter app, repository baseline, folder structure, README and environment template.

Visual checkpoint: owner opens localhost:3000 and confirms the starter application.

Acceptance: app starts; TypeScript/Tailwind work; Git works; secrets are excluded; local preview is accessible.

### Phase 2 — Database foundation and authentication

Tasks: connect Supabase; create migrations; create profiles and role model; implement login/logout/session handling; profile retrieval; administrator-managed user creation; activation/deactivation; role-aware navigation; RLS; server-side authorisation; permission tests.

Deliverables: initial schema, migrations, authentication and role enforcement.

Visual checkpoint: owner logs in and sees role-appropriate navigation.

Acceptance: login/logout work; protected routes reject unauthenticated users; public registration is unavailable; role checks and RLS are enforced; deactivated users lose access.

### Phase 3 — Application shell and main dashboard

Tasks: sidebar, header, page layout, summary cards, traffic monitoring section, map container, road-condition list, incident summary, ticketing summary and database-backed dashboard query structure. Use honest empty states until records exist.

Visual checkpoint: owner reviews the Enugu dashboard layout.

Acceptance: navigation and responsive layout work; empty states are clear; no fabricated statistics.

### Phase 4 — Road management and traffic monitoring

Tasks: roads table/migration, road forms/list/search/edit/activation, map integration, monitored location markers, traffic condition types, traffic report table/migration, officer report form, server timestamp, latest-valid-report calculation and Unknown state.

Visual checkpoint: owner creates a demonstration Enugu road, sees it on the map and submits an observation.

Acceptance: roads persist; saved locations display; authorised officers submit reports; current condition follows the latest valid report; no valid observation displays Unknown.

### Phase 5 — Freshness and incident management

Tasks: configurable validity setting; store report validity and expiry; server-side expiry exclusion; freshness states; refresh displayed conditions when expiry is crossed; preserve history; incident table and workflows; active incident display; historical incident view; expiry tests.

Visual checkpoint: owner sees Fresh, Becoming outdated, Expired and Unknown states and demonstrates expiry/history behaviour.

Acceptance: expired reports are excluded from current calculations; remain historically accessible; current conditions update; freshness indicators work; active/resolved incidents are recorded.

### Phase 6 — Vehicle and offender management

Tasks: vehicle/offender tables; registration forms; search; update; registration normalisation; duplicate prevention; detail pages; previous ticket history where available.

Visual checkpoint: owner registers and searches a vehicle and offender.

Acceptance: records persist; duplicate vehicles are prevented; search, validation and role restrictions work.

### Phase 7 — Violations and electronic ticketing

Tasks: violation table and management; fine configuration; Issue New Ticket workflow; vehicle search/retrieval; create new vehicle when required; offender selection/registration; violation and location selection; fine snapshot; officer/timestamp; unique ticket reference; ticket listing/search/detail; print layout; administrator-only cancellation with mandatory reason and audit.

Visual checkpoint: owner issues a complete ticket, views it and prints it.

Acceptance: ticket workflow works end-to-end; references are unique; fine snapshot is preserved; status begins Unpaid; printing works; unauthorised issuance/cancellation is rejected.

### Phase 8 — Payments and receipts

Tasks: payment table; ticket lookup; payment validation; full-payment workflow; transactional payment and ticket-status update; unique references; receipt generation/printing; payment history; duplicate/cancelled/already-paid prevention.

Visual checkpoint: owner finds an unpaid ticket, records payment and prints the receipt.

Acceptance: payment persists; ticket becomes Paid atomically; duplicates and invalid payments are blocked; receipt and history work.

### Phase 9 — Reports, analytics and audit

Tasks: current traffic and historical traffic reports; expired reports; congestion summaries; incident reports; ticket and payment reports; date/officer/violation/status filters; audit table and event capture; audit viewer; reconcile report calculations against database records.

Visual checkpoint: owner reviews actual traffic, ticket, financial and audit records.

Acceptance: reports use real records; filters work; revenue is accurate; cancelled tickets are excluded from collected revenue; expired traffic is included only in historical reporting; audit events are recorded.

### Phase 10 — Testing, security, deployment and defence

Tasks: TypeScript checks; lint; production build; unit/integration/end-to-end critical workflows; authentication/RLS/role checks; invalid inputs; duplicate vehicle/ticket/payment cases; traffic expiry/history; dashboard calculations; map fallback; environment/secret review; Vercel deployment; production environment configuration; migrations; smoke tests; demo data; user guide and defence sequence; known limitation documentation.

Visual checkpoint: owner inspects complete local and deployed applications.

Acceptance: production build succeeds; critical workflows and permissions pass; traffic freshness and payment integrity work; online application is accessible; demo sequence is executable; known limitations are documented.

## 11. Testing strategy

Testing begins during implementation, not only in Phase 10.

- Authentication: unauthenticated access, valid/invalid login, logout, deactivated account and role restrictions.
- Traffic: road creation, report submission timestamp, latest valid report, expiry exclusion, historical preservation, Unknown condition, freshness warning and new-report update.
- Incidents: create, update, resolve, permissions and history.
- Vehicles/offenders: create, search, update and duplicate vehicle prevention.
- Tickets: issue, unique reference, fine snapshot, print, authorised cancellation and audit trail.
- Payments: valid payment, status update, receipt, duplicate payment, cancelled/already-paid ticket and incorrect amount.
- Reports: filters, totals, cancelled-ticket handling and expired-report history.

Run focused tests after each increment and broader regression checks at phase boundaries. Report actual outcomes; do not claim unrun tests passed.

## 12. Security requirements

- Supabase Auth for authentication.
- PostgreSQL RLS for data protection.
- Server-side role checks for privileged actions.
- Service-role key server-only.
- Server-side input validation.
- Secrets excluded from Git and browser bundles.
- Payment operation atomicity.
- Unique ticket/payment/receipt references.
- Normalised vehicle registration uniqueness.
- Restricted ticket cancellation.
- Protected audit history for ordinary users.
- Least-privilege database permissions.
- Safe error handling that does not disclose credentials or sensitive internals.

## 13. Deployment

Local application: `http://localhost:3000`. It must remain available for development and visual inspection.

Online application: Vercel. Database and authentication: Supabase. Configure production environment variables, authentication redirect settings, migrations and production data access. Verify login and critical workflows after deployment. Production must not depend on the developer's computer being online.

## 14. Two-day delivery priorities

**Day 1:** Phase 1 foundation; Phase 2 authentication/database; Phase 3 dashboard shell; Phase 4 roads and reporting; Phase 5 freshness/incidents; begin Phase 6 vehicles/offenders.

**Day 2:** complete Phase 6; Phase 7 tickets; Phase 8 payments; Phase 9 reports/audit; Phase 10 testing/deployment/defence.

This is a time target, not permission to bypass acceptance criteria. If time is constrained, reduce cosmetic polish and nonessential reporting complexity first. Do not compromise authentication, data integrity, traffic expiry, ticket issuance or payment correctness. Report any deliverable that cannot be completed honestly; do not mark it complete.

## 15. Academic demonstration sequence

1. Administrator login and dashboard.
2. Show Enugu monitored roads and map.
3. Officer login and submit Free-flowing report.
4. Submit Heavy report for another road and show dashboard change.
5. Show freshness warning and expiry exclusion while retaining history.
6. Report and display an active incident.
7. Register vehicle and offender.
8. Select violation and issue a ticket.
9. Display/print ticket.
10. Finance Officer searches ticket and records payment.
11. Display/print receipt.
12. Administrator shows ticket statistics, revenue, outstanding fines and audit activity.

All synthetic records must be labelled as demo data.

## 16. Limitations to disclose

The MVP does not provide automatic vehicle GPS tracking, live vehicle-speed measurement, ANPR, CCTV detection, sensor-based monitoring, guaranteed live traffic feeds, automatic payment processing or integration with official government enforcement systems. It does not claim that sample fines are official penalties. Traffic information is based on officer-submitted observations and internal freshness rules; payments are manually recorded.

## 17. Definition of done

The project is complete only when:

- [ ] Local app runs.
- [ ] Online app is deployed and verified.
- [ ] Authentication and administrator-controlled account creation work.
- [ ] Role-based access and RLS work.
- [ ] Road management and map work.
- [ ] Officer traffic reporting works.
- [ ] Current road conditions are calculated correctly.
- [ ] Validity is configurable.
- [ ] Expired reports are excluded from current calculations and preserved historically.
- [ ] Freshness indicators and Unknown state work.
- [ ] Incident management works.
- [ ] Vehicle and offender management work.
- [ ] Violation and fine management work.
- [ ] Officers can issue unique, printable tickets.
- [ ] Ticket cancellation is restricted and audited.
- [ ] Finance Officers can record full payments.
- [ ] Duplicate/invalid payments are prevented transactionally.
- [ ] Receipts can be printed.
- [ ] Reports use actual database records.
- [ ] Activity logging works.
- [ ] Critical tests and security checks pass.
- [ ] Production build succeeds.
- [ ] Demonstration sequence is ready.
- [ ] Known limitations are documented.
- [ ] Project owner has approved all phases.

**Governing declaration:** Version 1.0 is the approved baseline. Changes require explicit project-owner approval and a decision-log entry. Codex must not silently change scope, technology, architecture, sequence or business rules.
