# Traffic Tracking and Ticketing Implementation System

An academic demonstration MVP for officer-submitted traffic observations and electronic ticketing in Enugu, Nigeria. The approved scope, architecture, and phase order are governed by the documents linked below.

## Governance

- [Project instructions](AGENTS.md)
- [Implementation roadmap](docs/implementation-roadmap.md)
- [Project charter](docs/project-charter.md)
- [Engineering standard](docs/engineering-standard.md)
- [Decision log](docs/decision-log.md)
- [Phase status](docs/phase-status.md)

## Current implementation

The application is a Next.js App Router modular monolith using TypeScript, Tailwind CSS, Supabase Auth/PostgreSQL, and Leaflet/OpenStreetMap. Phases 1–9 are approved and complete. Phase 10 is in progress; see [`docs/phase-status.md`](docs/phase-status.md) for actual evidence and remaining owner-dependent work.

The system supports officer-submitted road observations and freshness, incident management, vehicle/offender registries, violation configuration, ticket issuance and cancellation, manual payments and receipts, reports, and protected audit history. It does not provide automated or guaranteed live traffic measurements.

## Project documentation

- [User guide](docs/user-guide.md)
- [System architecture and database overview](docs/system-architecture.md)
- [Security and role permissions](docs/security-and-permissions.md)
- [Known limitations](docs/known-limitations.md)
- [Deployment guide](docs/deployment-guide.md)
- [Academic demonstration sequence](docs/academic-demonstration.md)
- [Defence notes](docs/defence-notes.md)
- [Technical and user documentation source](docs/Traffic_Tracking_and_Ticket_System_Technical_and_User_Documentation.md)
- [Academic defence guide source](docs/Traffic_Tracking_and_Ticket_System_Project_Defence_Guide.md)
- [Technical and user documentation PDF](docs/Traffic_Tracking_and_Ticket_System_Technical_and_User_Documentation.pdf)
- [Academic defence guide PDF](docs/Traffic_Tracking_and_Ticket_System_Project_Defence_Guide.pdf)

The PDF editions were generated from the Markdown sources and visually checked page by page. Production role smoke checks remain outstanding; see [`docs/phase-status.md`](docs/phase-status.md) for the evidence and limitations.

### Requirements

- Node.js `^22.13.0 || >=24.0.0`
- npm

### Install and run

```powershell
npm ci
npm run dev
```

The development server uses port 3000 when it is available. If another project is using it, choose an unused port without stopping that process:

```powershell
npm run dev -- --port 3001
```

Use the URL printed by Next.js in the terminal. To stop this project, press `Ctrl+C` in the terminal running its development server.

### Supabase environment

Copy `.env.example` to `.env.local` and fill it from the owner-authorized Supabase configuration without sharing keys in chat. `.env.local` is ignored by Git. `SUPABASE_SERVICE_ROLE_KEY` is server-only; never put it in a `NEXT_PUBLIC_` variable. Public registration must remain disabled. See the [deployment guide](docs/deployment-guide.md) and [Phase 2 Supabase setup](docs/supabase-phase-2-setup.md).

### Available checks

```powershell
node --test tests/unit/*.test.mjs
npm run typecheck
npm run lint
npm run build
```

## Project structure

```text
src/
  app/             Next.js routes, root layout, and global styles
  components/      Shared presentation components
  lib/supabase/    Supabase integration boundary (connection deferred)
  modules/         Business modules, added as their phases are authorised
```

Feature-specific components, schemas, services, queries, and types belong with their business module. Add subfolders when a phase introduces real code for them; avoid empty folders and placeholder feature implementations.
