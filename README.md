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

The application uses the Next.js App Router with TypeScript, Tailwind CSS, and Supabase Auth/PostgreSQL. Phase 2 implements account access and profile/role management. Traffic operations and ticketing are later-phase work.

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

Copy `.env.example` to `.env.local` for a dedicated nonproduction Supabase project. The service-role/secret key is server-only. Never put a secret key in a `NEXT_PUBLIC_` variable or commit `.env.local`. Public registration must be disabled in Supabase Auth settings. Follow [`docs/supabase-phase-2-setup.md`](docs/supabase-phase-2-setup.md) to provision a first administrator and disposable role accounts.

### Available checks

```powershell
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
