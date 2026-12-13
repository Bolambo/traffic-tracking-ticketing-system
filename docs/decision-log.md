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
