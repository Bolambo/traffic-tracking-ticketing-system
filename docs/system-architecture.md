# System architecture and database overview

## Architecture

Traffic Tracking and Ticket System is a single Next.js App Router modular monolith. TypeScript and Tailwind CSS implement the web application. Supabase provides PostgreSQL and Auth; OpenStreetMap tiles are rendered by Leaflet. Vercel is the approved web host. GitHub `main` is the source and deployment integration branch.

```mermaid
flowchart LR
  Browser --> Next[Next.js App Router]
  Next --> Auth[Supabase Auth]
  Next -->|signed-in server client| DB[(Supabase PostgreSQL)]
  Next -->|server-only invitation administration| Auth
  DB --> RLS[Row Level Security and RPC authorization]
  Browser -->|map tiles| OSM[OpenStreetMap]
  GitHub --> Vercel
  Vercel --> Next
```

The browser receives public Supabase URL/publishable key values and authorized response data. The service-role key is isolated in `src/lib/supabase/admin.ts`, which imports `server-only`; database reads/writes normally use the signed-in SSR client so RLS applies.

## Application layers

- `src/app`: route composition, layouts, protected pages and loading/error boundaries.
- `src/modules`: feature actions, queries, services, schemas, components and pure rules.
- `src/lib/supabase`: browser-safe public configuration, server SSR client, server-only admin client and session refresh.
- `src/components`: shared application shell and presentation.
- `src/types/database.ts`: application-facing database row, enum and RPC types.
- `supabase/migrations`: ordered schema/function/policy changes; the owner reports all twelve migration versions synchronized to the project.
- `supabase/tests`: dependency-free PostgreSQL permission scripts that use transaction rollback.
- `tests/unit`: Node built-in test-runner coverage. No separate integration or browser automation framework is configured.

Business logic is enforced at multiple boundaries: server authorization guards protect pages/actions, PostgreSQL functions validate privileged mutations, and RLS and grants restrict table access.

## Main data entities

| Entity | Purpose and key integrity rules |
|---|---|
| `profiles` | Auth-linked identity, active state and one of Administrator, Traffic Officer or Finance Officer. |
| `roads` | Saved road locations with validated coordinates and active state. |
| `traffic_reports` | Immutable officer observations, server timestamp, validity snapshot and expiry. Current conditions select the latest unexpired report; expired observations remain historical. |
| `traffic_settings` | Singleton default validity setting, initially 30 minutes; changes affect future reports. |
| `traffic_incidents` | Independent active/resolved event history, reporter and server timestamps; does not update road condition. Evidence uses a private Supabase Storage bucket. |
| `offenders`, `vehicles` | Registry records with normalized unique vehicle registrations and explicit offender associations. |
| `violation_types` | Administrator-managed active/inactive categories and exact numeric NGN fine configuration. |
| `tickets` | Immutable issue reference, officer, selected vehicle/offender/violation, fine snapshot, status and cancellation audit data. |
| `payments` | One full manual payment per ticket, unique payment/receipt references and recorder; creation and Paid status update are atomic. |
| `activity_logs` | Append-only record of authorized operational and administrative events. Ordinary users cannot edit/delete audit rows. |

## Important workflows

- **Freshness:** PostgreSQL stores a per-report validity snapshot, calculates expiry using server time, excludes expired reports from current-condition views, and retains history. Dashboard client timers request router refresh at database-supplied transitions; they do not calculate authoritative freshness.
- **Ticket issue:** A database RPC validates current active profile/role, resolves selected records, captures the fine snapshot and generates the unique ticket reference.
- **Payment:** A database transaction/function validates unpaid status and exact amount, inserts one payment with unique references and marks the ticket Paid atomically.
- **Audit:** Database triggers/functions record events. The audit query authorizes an active Administrator and does not expose direct table access.

## Migration order

The owner-provided Supabase CLI screenshot shows Local and Remote versions matching for all twelve ordered migration files listed in `docs/phase-status.md`. Phase 10 has not added a migration. Do not apply or recreate migrations without explicit authorization.
