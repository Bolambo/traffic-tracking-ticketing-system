# Architecture and Scope Decision Log

This log records project decisions that must remain consistent during implementation. New entries require project-owner approval.

## Approved baseline decisions

| ID | Decision | Approved position | Rationale / consequence |
|---|---|---|---|
| D-001 | Project identity | Traffic Tracking and Ticketing Implementation System | Combines road-condition monitoring and traffic ticketing. |
| D-002 | Demonstration geography | Enugu, Enugu State, Nigeria | Use validated Enugu road/location records for demonstration. |
| D-003 | Meaning of traffic tracking | Monitoring road movement conditions, congestion and incidents | Not individual vehicle GPS tracking. |
| D-004 | Traffic-data source | Manual observations submitted by authorised officers | Do not claim sensor-based or automatically measured live traffic. |
| D-005 | Reporting behaviour | Officers submit a report whenever they observe a meaningful change | The system recalculates road condition from submitted observations. |
| D-006 | Traffic condition categories | Free-flowing, Moderate, Heavy, Blocked; Unknown is system-derived | Unknown applies when no valid report exists. |
| D-007 | Current-condition rule | Most recent valid report for a road determines current condition | Do not average conflicting categorical reports. |
| D-008 | Traffic freshness | Configurable validity; initial demonstration default 30 minutes; warning at 75% elapsed | Expired reports excluded from current calculation but retained for history. |
| D-009 | Dashboard priority | Traffic monitoring is the primary dashboard view; ticket statistics are secondary | Reflects the core monitoring purpose. |
| D-010 | External traffic APIs | No paid/external API dependency in MVP | Any free-feed proposal requires verified Enugu coverage and owner approval. |
| D-011 | Map source | OpenStreetMap with Leaflet-compatible rendering | Map data is not a source of live traffic speed or congestion. |
| D-012 | Application stack | Next.js App Router, TypeScript, Tailwind CSS, Supabase PostgreSQL/Auth, Vercel | Fixed for the MVP. |
| D-013 | Architecture | Modular monolith | No microservices or separate backend. |
| D-014 | Development infrastructure | Git/GitHub, local preview and Vercel online deployment | Keep local visual review available throughout work. |
| D-015 | User roles | Administrator, Traffic Officer, Finance Officer | Role permissions are enforced server-side and through RLS. |
| D-016 | Account registration | Administrator-controlled account creation; no public registration | Prevent open sign-up. |
| D-017 | Ticket status | Unpaid, Paid, Cancelled | New tickets start Unpaid; cancellation is administrator-controlled and audited. |
| D-018 | Fine values | Fine schedule configurable; demo values illustrative only | Do not represent examples as official Nigerian penalties. |
| D-019 | Fine history | Ticket stores fine amount snapshot at issuance | Later fine changes must not rewrite historical tickets. |
| D-020 | Payment method | Manual recording only; no payment gateway | Bank transfer, POS, cash or other. |
| D-021 | Payment rule | Full payment in one transaction; one payment per ticket in MVP | Prevent duplicates and ensure payment/status atomicity. |
| D-022 | Currency/time | NGN; Africa/Lagos; DD/MM/YYYY display | Store timestamps timezone-safely. |
| D-023 | Delivery target | Two-day academic MVP | Prioritise working core workflows; do not bypass acceptance criteria. |
| D-024 | Roadmap authority | Roadmap Version 1.0 governs phase order and scope | Material changes require explicit owner approval and log entry. |
| D-025 | Visual checkpoints | Inspect and test each meaningful increment locally | Do not defer inspection until the application is complete. |
| D-026 | Phase progression commit gate | Every owner-approved phase must be committed locally and the working tree confirmed clean before the next phase begins | Keeps phase approvals and implementation checkpoints reviewable across all ten phases. Approved by the project owner on 09/12/2026. |
| D-027 | Last active administrator safeguard | Prevent demotion or deactivation of the final active administrator | Preserves an active administrative recovery path. An additional active administrator must exist before the current final administrator can be demoted or deactivated. Approved by the project owner on 10/12/2026. |
| D-028 | Auth user/profile deletion behavior | Retain `ON DELETE CASCADE` from `auth.users` to `public.profiles`; normal account management uses deactivation and no account-deletion feature is introduced | Keeps the profile dependent on its Auth identity. Deleting an Auth user outside normal account management also deletes its profile. Approved by the project owner on 10/12/2026. |
| D-029 | Invitation profile-setup failure | If an invitation succeeds but profile assignment fails, retain the Auth user and trigger-created inactive profile, and report that administrator recovery is required before granting access | Avoids automatic Auth-user deletion under D-028 and preserves a safe recovery path. Approved by the project owner on 10/12/2026. |
| D-030 | Default Supabase invitation flow | Keep Supabase's default Invite user email template using `{{ .ConfirmationURL }}`; direct invitation redirects to the application callback, which handles the verified browser fragment; password setup does not change profile role or activation | Supports the approved invitation/password setup flow without custom SMTP or email-template changes. Owner confirmed on 12/12/2026 that John Aldric received and accepted the invitation, set his password, logged in, and appeared as an Active Traffic Officer. |
| D-031 | Phase 4 migration-ledger reconciliation | For manually applied migrations, inspect the actual Supabase migration-ledger schema and recorded versions first; if an applied version is missing, use the official `supabase migration repair <version> --status applied --remote=<project-ref>` command for only that version. Never blindly insert ledger rows or rerun migrations. | Preserves reliable migration history and prevents duplicate DDL. The Supabase CLI documents `migration repair` as changing migration history without applying migration SQL (https://supabase.com/docs/reference/cli/supabase-migration-repair). Owner authorized this reconciliation procedure on 12/12/2026. The official `supabase` npm package v3.6.0 is pinned as a dev dependency. On 13/12/2026 an initial owner-authorized CLI attempt resolved `Oscar Project` (`esghtnxzxsnopsnfsbtl`, `production`) but failed with `DbConfigLoginRoleNetworkError: TransportError`; the project-list API call failed with `ProjectsListNetworkError`. The owner subsequently reported that the official CLI repair/list workflow successfully reconciled the already-applied Phase 4 versions `20261212000100` and `20261212000200`. During the final audit, the read-only local CLI list again resolved the correct project but returned `AccessTokenRequiredError`, so the reconciliation is recorded as owner-verified rather than independently re-read in this session. No migration SQL was rerun during reconciliation or the final audit. |
| D-032 | Legacy traffic-report freshness backfill | On Phase 5 migration, assign each existing Phase 4 report a 30-minute validity snapshot and set `expires_at` to its original `submitted_at` plus 30 minutes; preserve all original report fields and timestamps. Reports already older than 30 minutes become expired but remain in history. | Implements the approved owner instruction of 13/12/2026 while retaining historical evidence and making the one-time legacy backfill deterministic. |
| D-033 | Configurable report validity | The singleton default is initially 30 minutes and Administrators may configure 1–1,440 minutes. Store the selected validity and calculated expiry on each new report; setting changes apply only to future reports and never rewrite existing snapshots. | Prevents configuration changes from retroactively extending or shortening historical report validity. Approved by the owner on 13/12/2026. |
| D-034 | Traffic freshness boundaries | Becoming outdated begins at 75% of the report's validity period; reports are Fresh before that instant, Becoming outdated from that instant until expiry, and Expired at or after `expires_at`. Current freshness is evaluated using database time. Unknown means no unexpired report remains for the road. | Makes threshold boundaries deterministic and excludes stale reports from current conditions while preserving history. Approved by the owner on 13/12/2026. |
| D-035 | Phase 5 incident permissions | Active Traffic Officers may create incidents and resolve incidents they reported. Administrators may view, create and resolve all incidents. Finance Officers have no incident access. | Defines least-privilege access for incident workflows. The initial implementation limits Traffic Officer reads to their own reported incidents, interpreting “permitted incident records” conservatively; expanding that read scope requires owner approval. Approved by the owner on 13/12/2026 for the later incident increment. |
| D-036 | Phase 5 incident evidence | Incident evidence is limited to JPEG, PNG and WebP images, up to 5 MB each and 3 per incident, in a private Supabase Storage bucket with authorized access only. | Keeps optional evidence within the existing Supabase platform and prevents public access. Approved by the owner on 13/12/2026 for the later incident increment. |
| D-037 | Phase 6 vehicle/offender permissions | Active Administrators may view, search, create and update all vehicle and offender records. Active Traffic Officers may view and search all records, create records, and update only records they personally created. Finance Officers have no direct registry access. Inactive and unauthenticated users are denied. | Applies the owner-approved least-privilege role matrix through server authorization and PostgreSQL RLS. Approved 14/12/2026. |
| D-038 | Phase 6 field requirements | Offender full name is required; phone, address, driver's licence number and notes are optional. Vehicle registration number and type are required; make, model, colour, offender association and notes are optional. | Implements the approved data requirements while avoiding unnecessary personal data. Approved 14/12/2026. |
| D-039 | Vehicle registration normalization | Store vehicle registration numbers in uppercase after removing whitespace while preserving punctuation; enforce canonical uniqueness in PostgreSQL. | Prevents case- and spacing-only duplicates even when data is written outside the application validator. Approved 14/12/2026. |
| D-040 | Vehicle/offender association and future tickets | A vehicle may have one optional associated offender. A future ticket must store its selected offender independently; the vehicle association must not automatically determine the ticket offender. | Keeps the registry association separate from the offender actually selected for a later enforcement event. Approved 14/12/2026. |
| D-041 | Phase 7 violation catalogue | Only active Administrators manage violation categories and configured NGN fine amounts. Categories retain an active/inactive status; no catalogue values are seeded without Administrator configuration. | Keeps category and fine configuration within the approved administrative boundary and avoids inventing configured values. Approved by the owner on 15/12/2026. |
| D-042 | Phase 7 ticket access | Active Administrators and Traffic Officers may issue tickets. Active Administrators, Traffic Officers and Finance Officers may view tickets. Only Administrators may cancel tickets. | Defines the approved role boundaries for ticket operations. Approved by the owner on 15/12/2026. |
| D-043 | Phase 7 ticket snapshots and identity | Ticket references are unique, system-generated and non-editable. Each ticket preserves its violation name and fine amount as issued; fine configuration changes apply to future tickets only. The actual offender is explicitly selected for each ticket, and issuer identity and issue time are server-controlled. | Preserves historical ticket facts and prevents a vehicle's optional registry association from asserting responsibility. Approved by the owner on 15/12/2026. |
| D-044 | Phase 7 ticket cancellation | Cancellation is Administrator-only, requires a reason, preserves the original ticket, and creates an audit record. | Prevents silent removal and preserves the cancellation decision. Approved by the owner on 15/12/2026. |
| D-045 | Ticket reference format | Generate immutable references as `OSCAR-YYYYMMDD-N`, where the date is the UTC issue date and `N` is a global PostgreSQL sequence value, protected by a unique constraint. Sequence gaps after rollback are acceptable. | The sequence safely allocates distinct values during concurrent issuance; the UTC date keeps references readable without relying on browser clocks. Owner-approved 16/12/2026. |

### Phase 6 Increment 1 implementation record — 15/12/2026

D-037–D-040 are unchanged. The local migration and application validators use the same standard ASCII whitespace set (space, tab, line feed, carriage return, form feed and vertical tab) for trimming required/optional text and canonicalizing registrations. Optional text containing only that whitespace becomes `NULL`; registration punctuation is preserved. PostgreSQL remains authoritative through checks, triggers, a unique constraint, authenticated column grants and RLS; `service_role` has no registry table grants. This is implementation evidence, not a new scope or permission decision.

## Phase 5 verification record — 13/12/2026

D-032 through D-036 remain unchanged. The owner confirms the freshness and incident migrations are applied to `Oscar Project` (`esghtnxzxsnopsnfsbtl`), `public.create_traffic_incident` exists, and all five migration versions are synchronized. The owner also confirms the live freshness, road/map update, incident creation, ownership, resolution/history, and Administrator picture-attachment workflows described in the Phase 5 status record. The current local linked reference matches the reported project. This execution did not independently reread the remote ledger or run either rollback-only SQL permission test: the local Supabase CLI had no available access token and `psql` is unavailable. The 44 local unit tests, typecheck, lint, production build, and diff check passed; they do not replace remote SQL-test evidence. No role-permission decision changed and no remote operation was performed in this review.

## Phase authorization record

- **17/12/2026 — Phase 8 authorized:** The project owner authorized Phase 8 after Phase 7 was formally approved, committed, pushed to `origin/main`, and verified clean and synchronized. Phase 8 follows Roadmap Version 1.0 Module 11 and Phase 8 acceptance criteria. Existing D-020 (manual payment methods only) and D-021 (full payment per ticket, atomically updates ticket status) govern implementation; no payment gateway or new external service is approved. D-045 remains unchanged. Phase 9 remains Not Started.

## Change request template

For a proposed change, record:

- **Decision ID:**
- **Date proposed:**
- **Requested by:**
- **Current approved position:**
- **Proposed change:**
- **Reason:**
- **Impact on scope, schedule, architecture, database, security and tests:**
- **Alternatives considered:**
- **Project owner decision:** Pending / Approved / Rejected
- **Approval date:**
- **Documents updated:**

No proposed change is effective until explicitly approved by the project owner.
