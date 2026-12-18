# Traffic Tracking and Ticket System

## Complete Technical and User Documentation

**Demonstration location:** Enugu, Enugu State, Nigeria
**Edition:** Project owner and academic handover
**Prepared:** 18 December 2026
**Roadmap baseline:** Approved Implementation Roadmap v1.0

This manual describes the application and database represented by the repository at this edition. It distinguishes implemented behavior from owner-reported live checks and from checks that could not be independently repeated in this environment. It is not a substitute for the approved roadmap, security review or owner-managed provider configuration.

## Chapter 1: Introduction

### 1.1 Background

Traffic administrators need a consistent way to maintain monitored road locations, record observations made by authorized officers and retain operational history. Traffic enforcement also requires connected vehicle, offender, violation, ticket, payment and audit records. This project brings these workflows together in one web application for an academic minimum viable product (MVP) demonstrated in Enugu, Nigeria.

### 1.2 Problem statement

Separate manual records can make it difficult to see which road observation is current, preserve the observation history, maintain enforcement records, and restrict financial and administrative operations to the right users. The application provides shared, database-backed records and role-checked workflows. It does not measure traffic automatically.

### 1.3 Aim and objectives

The aim is to implement a practical traffic monitoring and ticket administration system. Its objectives are to maintain a road directory and map; record authorized officer observations and incidents; indicate observation freshness; register vehicles and offenders; configure violation categories; issue traceable tickets; record full manual payments and receipts; and provide role-controlled reports and audit history.

### 1.4 Scope

The implemented scope covers authentication and account management, road management, manual traffic reports, freshness, incidents, vehicle and offender registries, violation management, tickets, payments and receipts, reports, audit records, responsive application navigation and deployment configuration. Enugu is the demonstration location. Real road coordinates and operational observations must come from verified, authorized sources.

### 1.5 Demonstration context

The application is a web MVP. The configured online target is `https://traffic-tracking-ticketing-system.vercel.app`; the local development URL is `http://localhost:3000`. The Supabase project has the provider name “Oscar Project” and reference `esghtnxzxsnopsnfsbtl`; those are provider identifiers, not the product name. The environment label reported by Supabase CLI is `production`, and the owner has authorized this existing project for the system. Do not interpret the label by itself as evidence of customer-facing operational use.

## Chapter 2: System Requirements

### 2.1 Functional requirements implemented

- Authenticate administrator-provisioned users, maintain sessions and deny inactive accounts.
- Manage monitored roads and show saved locations on an OpenStreetMap/Leaflet map with a road-list fallback.
- Accept manual traffic observations with a server-generated reporter, submission timestamp, validity snapshot and expiry.
- Calculate a road’s current condition from its latest unexpired report; show Unknown if none exists; preserve expired reports in history.
- Configure the default validity for future reports and show freshness states.
- Record incidents independently of road-condition calculations; support active and resolved history and protected evidence attachments.
- Search and maintain vehicles and offenders with database-backed normalization and duplicate registration prevention.
- Manage violation categories and configured fine amounts, issue uniquely referenced tickets with immutable fine snapshots, and cancel tickets only through the authorized reason-required workflow.
- Record one full manual payment per ticket atomically with the ticket status transition; produce payment history and receipts.
- Provide role-filtered reports and an administrator-only audit viewer.

### 2.2 Non-functional requirements

The system uses server-side authorization and PostgreSQL Row Level Security (RLS), database constraints for integrity, shared validation, timezone-safe timestamps, honest empty/unavailable states, responsive layouts, and secret-safe configuration. The architecture remains a single modular application rather than a set of services.

### 2.3 Roles

The roles are Administrator, Traffic Officer and Finance Officer. Their specific permissions are in Chapter 5 and `docs/security-and-permissions.md`. An account must be both authenticated and active to use protected areas.

### 2.4 Operating and deployment requirements

The repository specifies Node.js `^22.13.0 || >=24.0.0` and npm. Local setup uses `npm ci`, `.env.example` as a variable-name template, owner-supplied secret values in ignored `.env.local`, and `npm run dev`. The deployed application uses Vercel; authentication and PostgreSQL use the owner-authorized Supabase project. Never commit `.env.local` or expose its values.

## Chapter 3: System Architecture

### 3.1 Architecture overview

The application is a Next.js App Router modular monolith written in TypeScript and styled with Tailwind CSS. Server pages and Server Actions coordinate validation, authorization and data access. Supabase Auth manages identities and sessions. PostgreSQL stores application records and enforces integrity, RLS and trusted database functions. Leaflet renders saved road coordinates on OpenStreetMap tiles.

```text
Administrator / Traffic Officer / Finance Officer
                         |
                         v
              Browser (responsive web UI)
                         |
                         v
        Next.js App Router modular monolith
            | session and role checks
            | validation, queries and actions
            +-------------------> Supabase Auth
            +-------------------> Supabase PostgreSQL
            |                    tables, RLS, RPCs
            +--> Leaflet map --> OpenStreetMap tiles

GitHub main branch ----------------> Vercel deployment
```

| User device | Application layer | Data and identity layer | Supporting service |
|---|---|---|---|
| Browser on desktop, tablet or phone | Next.js routes, server-rendered pages, Server Actions, module queries and responsive components | Supabase Auth and PostgreSQL tables, views, RLS policies and RPC functions | OpenStreetMap tile service for map background; Vercel for hosted Next.js deployment |
| Authenticated user submits a workflow | Server checks session, active profile, role and input; calls Supabase through the approved server/client boundary | Database checks constraints, RLS and function authorization; stores trusted identities and timestamps | GitHub `main` is connected to the existing Vercel deployment according to owner-reported configuration |

The map is presentation/context for saved locations. OpenStreetMap does not provide verified current traffic speed or congestion. When map tiles are unavailable, the saved road list remains the data fallback.

### 3.2 Frontend and server responsibilities

The App Router organizes authentication and protected dashboard pages. Reusable components handle forms, lists, badges, maps, navigation, tables and printable documents. Business rules and data access reside in module schemas, actions, services, queries and database functions rather than being trusted to browser state. The browser never receives the service-role key.

### 3.3 Supabase integration

Supabase Auth sessions are maintained for server-rendered application use. The proxy refreshes session claims. User-facing database access is protected by RLS and explicit grants. Privileged Auth administration is restricted to a server-only module. Critical ticket and payment operations use database RPCs so the database controls actor identity, snapshots, uniqueness and atomic state transitions.

### 3.4 Data model and important relationships

The twelve version-controlled migrations create the following implemented core entities and relationships:

| Entity | Purpose and principal relationships |
|---|---|
| `profiles` | Application role, active status and display/contact profile linked to `auth.users`; an Auth deletion cascades to its profile, while normal management uses deactivation. |
| `roads` | Monitored road/location with coordinates and active flag; referenced by traffic reports and incidents, and optionally by tickets. |
| `traffic_reports` | Observation linked to a road and reporting Auth user; includes condition, optional description, server submission time, validity snapshot and expiry. |
| `traffic_settings` | Singleton default validity setting, initially 30 minutes; authorized Admin changes affect future reports only. |
| `traffic_incidents` | Incident linked to a road and reporting profile; stores type, description, status, server time, resolution details and optional evidence references. |
| `offenders` | Person record with required name and optional phone, address, licence number and notes. |
| `vehicles` | Normalized unique registration, type and optional vehicle details; optional offender link is a registry association only. |
| `violation_types` | Configurable violation category, fine amount and active state. |
| `tickets` | Immutable reference, explicit offender, vehicle, violation and optional road links, fine snapshot, issuer, timestamp and status/cancellation metadata. |
| `payments` | One full payment per ticket in the MVP, with generated payment/receipt references, method, amount, recorder and timestamp. |
| `activity_logs` | Append-only actor/action/entity/time/context audit records for protected operations. |

| Relationship flow | Integrity meaning |
|---|---|
| Road → traffic reports / incidents | A report or incident points to an existing road; inactive-road rules are enforced for operational submission. |
| Offender → vehicles | A vehicle may optionally be associated with an offender. |
| Offender + vehicle + violation → ticket | A ticket explicitly stores its selected offender; a vehicle’s linked offender is not silently substituted. Fine and violation details are snapshotted at issuance. |
| Ticket → payment | A unique ticket relationship prevents a second payment; payment insertion and ticket status change are atomic. |
| Auth user/profile → operational records and audit | Server/database-generated actor identifiers preserve accountability. |

Database object names and constraints are represented in `supabase/migrations/`. The installed remote migration history was owner-verified as synchronized across all twelve versions; this document does not claim a new remote catalog inspection.

### 3.5 Authentication, authorization and data protection

Protected pages require an active profile. Role-aware navigation is a convenience, not a security boundary. Route guards and Server Actions repeat permission checks, and database RLS/RPC authorization protects direct data access. Anonymous and inactive users are denied protected operations. Public registration is disabled. Sensitive environment values remain in provider settings or ignored local environment files.

### 3.6 Deployment architecture

GitHub repository `Bolambo/traffic-tracking-ticketing-system` uses `main`; owner documentation says the existing Vercel project is connected to that branch. Vercel hosts the Next.js application. Supabase supplies Auth and PostgreSQL. The project requires the existing environment variables by name only: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `APP_BASE_URL`. Values are not included in this manual.

## Chapter 4: System Modules

### 4.1 Authentication and account management

`/login` authenticates users. `/auth/callback` completes Supabase invitation verification and `/auth/set-password` lets the invited user establish a password. Accepting an invitation does not assign a different role or activate the account. Administrators manage accounts at `/users`; deactivated users are denied protected access. Public self-registration and routine account deletion are not provided.

### 4.2 Dashboard

`/dashboard` presents saved traffic monitoring data first, then available incident, ticket, payment and recent activity summaries according to role. Data is read from authorized database queries. Empty/unavailable states must not be misrepresented as operational zeroes. The freshness refresh component uses the database’s next transition and asks the router to refresh; browser clocks do not decide authoritative expiry.

### 4.3 Road management

Administrators use `/roads`, `/roads/new` and `/roads/[roadId]` to search, register, edit and activate/deactivate roads. Road creation requires a unique normalized code, validated fields and latitude/longitude. The map renders only saved records and coordinates.

### 4.4 Traffic observations and monitoring

An authorized Traffic Officer opens a road and submits a condition (Free-flowing, Moderate, Heavy or Blocked) with an optional note. The database supplies reporter and timestamp. The latest valid report determines current condition; reports are not averaged. An observation can affect current condition only while unexpired. Expired reports remain available to historical reporting.

### 4.5 Traffic freshness

Administrators configure the future-report validity at `/settings/traffic`, within the approved range 1–1,440 minutes; initial default is 30 minutes. Each report keeps its own validity snapshot and expiry, so a later setting change does not rewrite earlier observations. Freshness is Fresh before 75% of validity has elapsed, Becoming outdated at/after 75% and before expiry, Expired at/after expiry, and Unknown when no unexpired observation exists. Database timestamps are authoritative.

### 4.6 Incident management

Authorized users use `/incidents`, `/incidents/new`, `/incidents/[incidentId]` and `/incidents/history`. Types are Accident, Vehicle Breakdown, Road Obstruction, Road Closure and Other Traffic Disruption. Active incidents can be resolved with resolution time, actor and optional notes. Resolved incidents remain historical. Traffic Officers create incidents and resolve those they reported; Administrators manage all; Finance Officers have no incident access. Optional evidence is stored in a private Supabase Storage bucket, restricted to JPEG, PNG or WebP, up to 5 MB per image and three per incident. Incident records do not themselves alter the road-condition calculation.

### 4.7 Vehicle registry

Authorized registry users search `/vehicles`, create at `/vehicles/new` and inspect `/vehicles/[vehicleId]`. Registration values are canonicalized to uppercase with whitespace removed while punctuation is preserved; PostgreSQL enforces normalized uniqueness. Vehicle fields include required registration and type, optional make/model/colour, optional offender association and notes. Linked ticket history is shown where available.

### 4.8 Offender registry

Authorized users search `/offenders`, register at `/offenders/new` and inspect `/offenders/[offenderId]`. Full name is required. Phone, address, driver’s licence number and necessary notes are optional. Traffic Officers can update only records they created; Administrators can update all registry records. The registry avoids unnecessary personal data.

### 4.9 Violation management

Administrators manage categories through `/violations`, including create, edit, activate/deactivate and fine amount. Duplicate names are rejected case-insensitively. Configured example fines are not represented as official penalties unless separately verified and approved. Traffic and Finance Officers have no direct registry management access.

### 4.10 Tickets

Administrators and Traffic Officers can issue tickets through `/tickets/new`; all three active roles may read tickets. Ticket creation uses an explicit offender selection, selected vehicle/violation, database-resolved fine snapshot, server-generated issuer/time and immutable unique reference. D-045 approves `OSCAR-YYYYMMDD-N`, using UTC issue date and a global PostgreSQL sequence; sequence gaps are acceptable. New tickets begin Unpaid. Administrators alone can cancel, with a required reason and audit record. Cancelled tickets remain in history.

### 4.11 Payments and receipts

Administrators and Finance Officers can view and record one full manual payment per ticket. Accepted methods are Bank Transfer, POS, Cash and Other. The database validates the amount and unpaid status, inserts payment and changes ticket status to Paid atomically. Cancelled, already-paid or amount-mismatched tickets are rejected. Payment and receipt references are database-generated and unique. Payment details, history and a print-ready receipt are available at `/payments`, `/payments/[paymentId]` and `/payments/[paymentId]/receipt`. There is no online payment gateway or partial-payment workflow.

### 4.12 Reports and analytics

`/reports` provides traffic, incident, ticket and payment reports. Available filters include applicable date ranges, officer, violation and status filters, with server-side database filtering. Current traffic summaries exclude expired observations; historical traffic reporting retains them. Collected revenue excludes cancelled tickets. Payment history/counts reflect recorded payment rows. Report availability follows the role matrix.

### 4.13 Audit records

`/audit` is restricted to active Administrators through server-side and database authorization. Database functions/triggers capture defined events such as account and role management, roads/traffic, incidents, registry, violation, ticket, payment and system-setting activity. Ordinary application users cannot update or delete audit records. Audit details avoid exposing credentials and selected sensitive operational values.

## Chapter 5: User Roles and Permissions

Navigation contains only role-appropriate links, while route guards, Server Actions and database RLS/RPC checks enforce access independently.

| Capability | Administrator | Traffic Officer | Finance Officer |
|---|---|---|---|
| Overview dashboard | Authorized summaries | Authorized summaries | Authorized summaries |
| User accounts and roles | Manage/invite/activate/deactivate | No | No |
| Roads and traffic settings | Manage | View active roads; submit observations | No direct access |
| Incidents | View/create/resolve all | View permitted records; create; resolve own | Denied |
| Vehicles/offenders | View/search/create/update all | View/search/create; update own-created | Denied |
| Violations and fine configuration | Manage | Denied | Denied |
| Tickets | View/issue/cancel with reason | View/issue; cannot cancel | View; cannot issue or cancel |
| Payments and receipts | View/record | Denied | View/record |
| Traffic and incident reports | Allowed | Allowed under record policies | Denied |
| Ticket reports | Allowed | Allowed | Allowed |
| Payment reports | Allowed | Denied | Allowed |
| Audit history | Allowed | Denied | Denied |

Unauthenticated and inactive users cannot use protected application areas. The database still applies RLS to data requests; hiding a link is not considered authorization.

## Chapter 6: Operational Workflows

### 6.1 Record an observation and calculate condition

1. Sign in as an active Traffic Officer.
2. Open `/roads` and select an active road.
3. Submit the observed condition and optional description.
4. The database records reporter, submission time, validity snapshot and expiry.
5. The road’s latest unexpired report supplies its current condition; the dashboard/map refreshes at database-provided freshness boundaries. If none is valid, condition is Unknown.

### 6.2 Manage an incident

1. Open `/incidents/new`, choose an active road, incident type and description, and optionally attach permitted images.
2. The database supplies reporting identity and time.
3. Authorized users view details. An Officer may resolve only an incident they reported; an Administrator may resolve any incident.
4. Resolved entries appear in history. Incident status is independent of road condition.

### 6.3 Register and associate vehicles/offenders

1. Search before creating to avoid duplicate records.
2. Enter the required offender name and only needed optional details.
3. Enter the vehicle registration and type; the system normalizes registration and rejects an existing canonical registration.
4. Optionally associate the vehicle with an offender.
5. The optional association is not a substitute for explicitly selecting the offender during ticket issue.

### 6.4 Configure a violation

An Administrator creates or updates a violation category, description and configured amount, then activates/deactivates it. Use an authoritative approved fine schedule if applicable; illustrative project values must be labeled as such.

### 6.5 Issue or cancel a ticket

1. An Administrator or Traffic Officer opens `/tickets/new`.
2. Search/select the vehicle, explicitly select its offender, choose a violation, and provide any required operational detail.
3. Review before confirming. The database validates active status and authorization, allocates a unique reference, captures issuer/time and stores a fine snapshot.
4. Open ticket detail or print view. It begins Unpaid.
5. If cancellation is necessary, an Administrator supplies a reason. The ticket remains in history and the action is audited.

### 6.6 Record payment and issue receipt

1. An Administrator or Finance Officer searches for an Unpaid ticket.
2. Confirm the full amount and select one of the approved manual methods.
3. Submit once. PostgreSQL validates and commits the payment plus Paid ticket transition atomically.
4. Review payment detail and receipt. Do not create a second payment for the ticket.

### 6.7 Reports and audit review

Open a permitted report, set applicable filters and inspect database-derived rows and totals. Use historical traffic reporting for expired observations. Administrators can open `/audit` to inspect protected operational events. Do not treat missing/unavailable data as a genuine zero unless the application reports a measured zero.

## Chapter 7: Security

### 7.1 Authentication and sessions

Supabase Auth is the identity provider. Server-side rendering uses the authenticated session. The proxy refreshes claims. Invitation callback verifies the Supabase invitation flow; password setup sets a password but does not grant a role or activate a profile. Public signup remains disabled. Deactivated users are rejected from protected access.

### 7.2 Authorization layers

1. Role-aware navigation exposes appropriate links.
2. Protected server pages require an active profile and the necessary role.
3. Server Actions repeat authorization before performing a mutation.
4. PostgreSQL RLS, explicit grants and controlled RPCs protect direct database access.

All four layers matter; presentation-level hiding alone is insufficient.

### 7.3 Database integrity and trusted operations

Migrations enforce primary/foreign keys, check and unique constraints, normalized vehicle registration, valid states and append-only history protections. Ticket and payment functions use database-generated actor IDs and timestamps. Ticket fine snapshots preserve the value at issuance. Payment function provides a single transaction for payment insert and ticket status change. Active Administrator safeguards protect the final administrator account.

### 7.4 Environment and secrets

`.env.example` lists the variable names and placeholders. Local values belong in ignored `.env.local`; Vercel values belong in its secure settings. `SUPABASE_SERVICE_ROLE_KEY` is server-only and must not be exposed in browser bundles, logs, documentation or Git. Never share passwords, tokens or private connection strings.

### 7.5 Audit and privacy

Audit history is append-only for ordinary application roles and its UI is Administrator-only. Offender information should be limited to required name and operationally necessary optional fields. Incident images are in a private bucket, and access is subject to authorization and approved file limits.

## Chapter 8: Installation and Deployment

### 8.1 Local setup

1. Install Node.js `^22.13.0 || >=24.0.0` and npm.
2. Clone the approved GitHub repository and check out `main`.
3. Run `npm ci`.
4. Copy `.env.example` to `.env.local` and enter owner-supplied values securely. Do not print or commit them.
5. Set `APP_BASE_URL` for the local origin and allow its Auth callback URL in Supabase when invitation testing is authorized.
6. Start `npm run dev` and open the URL printed by Next.js, normally `http://localhost:3000`.

The relevant environment variable names are `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `APP_BASE_URL`. The service-role key must remain server-only.

### 8.2 Local checks

The repository’s checks are:

```text
node --test tests/unit/*.test.mjs
npm run typecheck
npm run lint
npm run build
git diff --check
```

These local checks do not by themselves prove live database permissions or production behavior. SQL verification is executed separately using the authorized whole-file rollback-only procedure documented in the relevant Supabase setup guide.

### 8.3 Database migration discipline

All application schema is version-controlled under `supabase/migrations/`. Confirm the project reference, authentication, local/remote history and dry-run before applying an authorized migration. Never reset a populated project or re-run an already-applied migration to resolve a ledger mismatch. The owner reports all twelve project migrations applied and aligned. Phase 10 adds no database migration.

### 8.4 Vercel deployment and production configuration

The existing repository’s `main` branch is connected to the owner’s Vercel project. The owner-provided application URL is `https://traffic-tracking-ticketing-system.vercel.app`. Keep the current secure Vercel environment values, canonical HTTPS `APP_BASE_URL` and Supabase allowed redirect list consistent; change them only through owner-authorized provider settings. A push to the connected branch may trigger a deployment. Verify the deployment result and application smoke checks separately; this document does not claim production checks that were not executed.

### 8.5 Handover and provider access

Provider credentials and account recovery remain under owner control. This repository does not include secret values, service-role keys, user passwords or private storage URLs.

## Chapter 9: User Manual

### 9.1 Sign in, navigate and sign out

Open `/login`, sign in with the administrator-provisioned account, and confirm the displayed name and role. Desktop users use the role-aware side navigation; tablet/mobile users open the menu button, navigate and close it with Escape or the close control. Use Sign out to end the session. Contact an Administrator if an account is inactive. Public registration is unavailable.

### 9.2 Administrator

| Task | Steps |
|---|---|
| Review the dashboard | Open `/dashboard`; inspect saved roads, condition/freshness, active incidents, ticket/payment summaries and honest empty/unavailable states. |
| Manage roads | Open `/roads`; search or open `/roads/new`; enter verified road and coordinate data; use road detail for edits and activation. |
| Set future report validity | Open `/settings/traffic`; set 1–1,440 minutes and save. Existing report snapshots remain unchanged. |
| Manage incidents | Use `/incidents`, `/incidents/new`, incident detail and `/incidents/history`; add permitted evidence and resolve with details. |
| Manage registries | Search `/vehicles` and `/offenders`; use New and detail screens to register or update authorized records. |
| Manage violation categories | Open `/violations`; create, update, activate or deactivate a category and set its configured fine. |
| Issue a ticket | Open `/tickets/new`; search/select records, explicitly select an offender, review and confirm. |
| Cancel a ticket | Open ticket detail; submit a meaningful cancellation reason. |
| Record or review payment | Use `/payments` and `/payments/new` to find an unpaid ticket, verify full amount and record one manual payment. |
| Review reports and audit | Open `/reports` and a permitted report. Open `/audit` for Administrator-only audit history. |
| Manage accounts | Open `/users` to invite, change roles and activate/deactivate. Use deactivation for routine access removal; deletion is not an account-management workflow. |

### 9.3 Traffic Officer

Use `/dashboard` and `/roads` for authorized road information. Submit observations from a road detail page. Use `/incidents` to view permitted incidents, `/incidents/new` to report and resolve only your own reports. Search/create registry records and update only records created by you. Use `/tickets` and `/tickets/new` to view and issue. Select the offender explicitly. Access permitted traffic, incident and ticket reports. Payment and audit areas are restricted.

### 9.4 Finance Officer

Use `/tickets` to search/view. Use `/payments` and `/payments/new` to search an unpaid ticket, verify the complete amount, record the one allowed manual payment and view its detail/receipt. Use permitted ticket and payment reports. Roads, incidents, registries, violations, ticket issuance/cancellation and audit are restricted.

### 9.5 Map and data presentation

The map plots saved road coordinates. OpenStreetMap supplies basemap tiles; it does not verify traffic conditions. Read each condition and freshness indicator separately. If tiles fail, use the road list. A blank, Unknown or unavailable state should not be filled with invented data.

## Chapter 10: Testing and Verification

### 10.1 Automated local verification

The project uses Node’s built-in test runner rather than a mandatory extra test framework. The latest implementation record before this documentation task reports 126/126 unit tests passing, with typecheck, lint, production build and `git diff --check` also passing after the official-name correction. The final documentation commit run is recorded in `docs/phase-status.md`; documentation generation does not execute database tests.

### 10.2 Database verification evidence

Owner records report that all twelve local/remote migration versions match. The Phase 9 rollback-only SQL test was executed using the authenticated Supabase CLI and returned without a reported error. Pre-test and post-test fixture-residue queries returned zero rows. The CLI did not expose individual PASS notices; therefore this manual does not claim separately captured assertion output. SQL test execution is distinct from local unit tests.

### 10.3 Owner-confirmed application checks

Prior phase records include owner-confirmed role and workflow checks for road and traffic reporting, freshness/expiry, incident ownership/resolution and evidence, vehicle/offender restrictions, violation management, ticket issuance/cancellation, full manual payment/receipt, reporting and audit permissions. Phase 10’s attached owner brief now supplies desktop/mobile visual acceptance. That owner evidence is distinct from independent production smoke-test evidence.

### 10.4 Phase 10 verification boundary

The repository records local smoke checks for the login page and unauthenticated protected-route redirects, and prior Vercel integration status evidence. The current execution could not reach the hosted URL or independently verify production role-based smoke tests. Phase 10 therefore remains In Progress pending the outstanding hosted verification and formal owner phase approval. See `docs/phase-status.md` for current evidence.

### 10.5 Recommended repeatable check list

Run the commands in Chapter 8 after source changes. Use an authorized nonproduction database for direct permission assertions where available, and execute the entire approved rollback-only SQL script as one transaction. Inspect pre/post fixture residue. For application checks, use each authorized role and verify both page access and direct action denial. Do not fabricate a passing result when a check was not run.

## Chapter 11: Limitations and Future Improvements

### 11.1 Current limitations

- Traffic conditions are manual authorized observations, not measured live speeds.
- OpenStreetMap tiles are map context, not live traffic feeds.
- No automatic vehicle GPS tracking, ANPR, CCTV detection, speed sensors, AI traffic detection or guaranteed live traffic service exists.
- Incidents do not automatically change road condition.
- No online payment gateway or partial payment workflow exists; payments are full and manually recorded.
- Fine values are configurable and may be illustrative; the application does not certify them as official penalties.
- No native mobile app, paid SMS, government enforcement integration or external traffic API is included.
- No automated browser end-to-end framework is configured. Unit tests and SQL checks have distinct coverage and limits.
- Current deployment smoke-test evidence remains incomplete in the repository record; see Chapter 10 and phase status.

### 11.2 Future work governance

Future improvements require roadmap phase authorization and owner approval. This manual does not authorize new scope. Prioritize verification and operational handover before proposing additional features.

## Chapter 12: Maintenance and Handover

### 12.1 Account administration

Provision accounts through Administrator-managed invitation. Confirm the role and profile state through authorized administration. Deactivate accounts for ordinary offboarding. Do not use account deletion as a routine feature; the approved Auth/profile relationship cascades profile deletion if an Auth identity is removed outside application account management.

### 12.2 Database changes

Create an ordered SQL migration for every approved schema change. Inspect it, verify the exact linked project and remote history, run a dry-run, apply only with owner authorization, then record verification evidence. Never manually rewrite historical migrations after application. Maintain a commit checkpoint before moving to a subsequent phase.

### 12.3 Application maintenance

Keep dependencies within the approved stack; review security and compatibility before upgrades. Run tests, typecheck, lint, production build and diff checks. Review deployment logs without printing secrets. Keep the role matrix and phase evidence current.

### 12.4 Backup and recovery

The reviewed project documents do not establish a specific Supabase backup retention schedule or a tested restore procedure. The owner should confirm provider backup settings and recovery responsibilities in the secure provider console; this manual does not claim that backups or restore tests were verified.

### 12.5 Handover checklist

- Owner retains Supabase, GitHub and Vercel account recovery and secret access.
- `.env.local` remains local and ignored; committed templates contain placeholders only.
- Confirm current production variables and Auth callback allowlist securely.
- Confirm deployment status and role-based smoke checks after each production change.
- Preserve the migration ledger and phase approval/commit history.
- Use the companion `Traffic_Tracking_and_Ticket_System_Project_Defence_Guide.pdf` for presentation preparation.

\n
