# Setup and deployment guide

## Local development

### Requirements

- Node.js `^22.13.0 || >=24.0.0` (verified development environment: Node 24.11.1).
- npm.
- An owner-authorized Supabase project with the approved schema and public registration disabled.

### Configure

1. Run `npm ci` in the repository.
2. Copy `.env.example` to `.env.local`.
3. Obtain values from the owner-approved Supabase project. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY`. Set `APP_BASE_URL=http://localhost:3000` for local invitations. Do not paste values in chat or add `.env.local` to Git.
4. Add `http://localhost:3000/auth/callback` to the project's Auth allowed redirect URLs for local invitation testing.
5. Start `npm run dev`; use the exact URL printed by Next.js.

## Checks

```powershell
node --test tests/unit/*.test.mjs
npm run typecheck
npm run lint
npm run build
```

The database permission scripts are transaction-wrapped and end in rollback. Use the named project and whole-file procedure in the relevant `docs/supabase-phase-*-setup.md` only when authorized; do not run them against a target not positively verified.

## Vercel production configuration

The approved architecture deploys the existing GitHub `main` branch to Vercel and keeps Supabase as the database/Auth provider. The repository itself has no `.vercel` project link or Vercel project configuration. A Vercel CLI was not available in the local environment; do not assume a deployment URL or GitHub integration exists.

When the owner connects the existing GitHub repository `Bolambo/traffic-tracking-ticketing-system` to its Vercel project:

1. Select the existing repository, `main` as Production Branch, and the Next.js framework preset. Use the Node version accepted by `package.json` (`^22.13.0 || >=24.0.0`).
2. In Vercel's secure Environment Variables UI, set production `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `APP_BASE_URL`. Use the owner's existing secure project values; do not add secrets to Git or chat. Keep the service-role key server-only.
3. Set `APP_BASE_URL` to the canonical HTTPS production origin Vercel assigns or the owner-approved domain. In Supabase Auth, allow exactly `${APP_BASE_URL}/auth/callback` as a redirect URL. Do not change Auth security configuration without owner review.
4. Verify the already-applied twelve migration versions against the owner-provided migration record. Do not rerun or reset migrations as part of deployment.
5. Deploy using the connected GitHub workflow. Record the immutable deployment URL and production alias after Vercel reports Ready.
6. Run the smoke checklist below, using authorized role accounts and non-destructive workflows. Do not record a payment or create/delete accounts merely for smoke testing.

## Production smoke checklist

- The production URL serves `/login` over HTTPS and has no localhost dependency.
- Login and logout work for an authorized account; protected paths redirect unauthenticated users to `/login`.
- Administrator, Traffic Officer and Finance Officer route restrictions match `docs/security-and-permissions.md`; inactive account denial is checked without changing a real account unnecessarily.
- Dashboard displays saved data or honest empty/unavailable states. Map failure leaves the saved road list available.
- Traffic, freshness, incident, vehicle/offender, violation, ticket and report views load with their authorized role.
- Ticket and receipt print layouts omit application navigation.
- Verify payment access without recording an additional real payment; verify audit access is Administrator-only.
- Inspect Vercel runtime/build logs for application errors, not secret values.

## Current Phase 10 deployment status

The repository and existing local environment have been inspected, but no Vercel project is linked or discoverable in the local workspace, and no production URL or secure Vercel environment is accessible to this execution. Production environment variables and the matching Supabase callback allowlist are therefore not verified. The owner needs to connect or identify the existing Vercel project and configure its variables securely before deployment and live smoke tests can be completed. No production database or security setting was changed.
