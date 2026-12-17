# Security and role permissions

## Authentication and sessions

- Supabase Auth handles credentials and sessions. The SSR client stores session cookies; `src/proxy.ts` refreshes claims.
- Protected server routes call active-profile/role authorization. Server Actions repeat authorization instead of trusting navigation visibility.
- Login verifies the Auth user and active profile; inactive profiles are signed out. Public signup is disabled in the approved project configuration.
- The default Supabase invitation callback verifies invitation sessions and password setup does not assign or activate a role.

## Role matrix

| Capability | Administrator | Traffic Officer | Finance Officer |
|---|---:|---:|---:|
| Roads, traffic settings | Manage | View/submit observations | No direct traffic management |
| Incidents | View/create/resolve all | View allowed records; create; resolve own | Denied |
| Vehicles/offenders | View/create/update all | View/create; update own-created | Denied |
| Violations | Manage | Denied | Denied |
| Tickets | View/issue/cancel with reason | View/issue; no cancellation | View; no issuance/cancellation |
| Payments and receipts | View/record | Denied | View/record |
| Traffic/incident reports | Allowed | Allowed subject to incident RLS | Denied |
| Ticket reports | Allowed | Allowed | Allowed |
| Payment reports | Allowed | Denied | Allowed |
| Audit history | Allowed | Denied | Denied |

Inactive and unauthenticated accounts are denied protected access. These permissions are enforced both in server routes/actions and database RLS/RPC checks where data access occurs.

## Database security controls

- Application table access uses explicit grants and RLS from version-controlled migrations.
- Security-definer functions use a pinned empty search path and schema-qualified object references; execute grants are limited to intended roles.
- Ticket issue/cancel and payment recording use database functions for trusted identities, snapshots, references and atomic transitions.
- Audit rows are protected against ordinary-client update/delete. The audit viewer uses an Administrator-checked database query.
- Vehicle registration normalization and uniqueness are enforced by PostgreSQL as well as application validation.
- Incident evidence is stored in a private bucket with role/ownership policies and server-side type/size/count validation.
- Error responses shown to users are generic; secret values, tokens and passwords are not intentionally logged.

## Secret and deployment controls

- `.env.local` is ignored by `.gitignore`; `.env.example` contains variable names and placeholders only.
- `SUPABASE_SERVICE_ROLE_KEY` is read only by the `server-only` admin module. Never put it in a `NEXT_PUBLIC_` variable or client component.
- The Supabase publishable key is designed for browser use in conjunction with RLS; it is not a substitute for authorization.
- Set Vercel Production variables through the secure Vercel project settings; never paste values into ChatGPT or commit them.
- Production invitations require an HTTPS `APP_BASE_URL` and matching Supabase allowed callback URL.

## Evidence and remaining verification limits

The Phase 1–9 records document owner-run SQL permission checks and role/workflow acceptance. The Phase 9 rollback-only test returned without a reported error and its owner-provided pre/post fixture queries were empty; individual SQL assertion notices were not captured. The current local test suite validates business rules and server guard placement, but it is not a substitute for production penetration testing or a cross-browser automated E2E suite. Phase 10 must separately record local and production smoke-test evidence without claiming unexecuted checks.
