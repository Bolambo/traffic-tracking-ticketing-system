# Traffic Tracking and Ticketing Implementation System

An academic demonstration MVP for officer-submitted traffic observations and electronic ticketing in Enugu, Nigeria. The approved scope, architecture, and phase order are governed by the documents linked below.

## Governance

- [Project instructions](AGENTS.md)
- [Implementation roadmap](docs/implementation-roadmap.md)
- [Project charter](docs/project-charter.md)
- [Engineering standard](docs/engineering-standard.md)
- [Decision log](docs/decision-log.md)
- [Phase status](docs/phase-status.md)

## Phase 1 foundation

The application uses the Next.js App Router with TypeScript and Tailwind CSS. The current page is a foundation preview; authentication, database access, traffic operations, and ticketing are outside Phase 1.

### Requirements

- Node.js 20.9 or later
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

### Environment placeholders

`.env.example` lists the Supabase project URL and publishable key variable names with placeholders only. No Supabase credentials or database connection are required for the Phase 1 preview. When a later authorised phase requires Supabase, copy the file to `.env.local` and replace the placeholders with project values. Never put a secret key in a `NEXT_PUBLIC_` variable or commit `.env.local`.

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
