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

The owner confirms that the existing Vercel project is connected to the repository's `main` branch and is serving Traffic Tracking and Ticket System at [`https://traffic-tracking-ticketing-system.vercel.app`](https://traffic-tracking-ticketing-system.vercel.app). The repository has no local `.vercel` project link and a Vercel CLI is not available in this environment. Do not create another Vercel project or replace the existing environment configuration.

The owner-managed production configuration should continue to use:

1. GitHub repository `Bolambo/traffic-tracking-ticketing-system`, with `main` as the production branch and the Next.js framework preset. Use the Node version accepted by `package.json` (`^22.13.0 || >=24.0.0`).
2. Existing production variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `APP_BASE_URL`. Keep existing values in Vercel's secure UI; never print or commit them. The service-role key remains server-only.
3. `APP_BASE_URL` should be the canonical HTTPS production origin. The corresponding Supabase Auth callback must be allowed. Do not change either setting unless a concrete mismatch is found and the owner authorizes the change.
4. The owner-provided migration evidence records all twelve applied versions. Do not rerun or reset migrations as part of deployment.
5. A push to `main` should invoke the existing GitHub/Vercel integration. Verify Vercel reports Ready and record its deployment URL before production smoke checks.
6. Run the smoke checklist below using authorized accounts and non-destructive workflows. Do not record a payment or create/delete accounts merely for smoke testing.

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

The owner supplied the production URL and confirmed that the existing Vercel/GitHub connection is working. In this execution the browser host was unavailable and a direct HTTPS request failed to connect, so the production page, Vercel Ready state, role restrictions and responsive rendering could not be independently verified. No Vercel or Supabase settings, environment variables, database objects or production records were changed.
