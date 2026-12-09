# Project Instructions for Codex

## Authority and required reading

This repository builds the **Traffic Tracking and Ticketing Implementation System**. Before doing any work, read:

1. `docs/implementation-roadmap.md` — governing scope, architecture, phase order and acceptance criteria.
2. `docs/project-charter.md` — purpose, objectives, users and boundaries.
3. `docs/engineering-standard.md` — mandatory engineering and maintainability rules.
4. `docs/decision-log.md` — approved project decisions and authorised changes.
5. `docs/phase-status.md` — current phase, work status, evidence and owner approvals.

The roadmap controls scope and phase order. The engineering standard controls implementation quality. The project owner has final authority. If two documents conflict, stop and report the conflict; do not silently choose a new direction.

## Non-negotiable execution rules

- Implement only the phase and task explicitly authorised by the project owner.
- Never skip, combine, reorder or begin a future phase without explicit approval.
- Do not implement the whole application in one large prompt or code dump.
- Do not introduce unapproved features, dependencies, technologies, services or integrations.
- Do not change the approved stack, database approach, architecture or business rules without written owner approval and a decision-log entry.
- Do not remove approved requirements because they are inconvenient. Report blockers and propose the smallest compliant solution.
- Do not invent live traffic observations, operational statistics, official fine amounts, integrations or test results.
- Label synthetic/demo records clearly and keep them distinguishable from actual officer-submitted records.
- Never expose secrets, Supabase service-role credentials or private environment values in browser code, logs, commits or documentation.
- Never commit `.env` files. Use `.env.example` with variable names and placeholders only.

## Required work cycle

For every meaningful increment:

1. State the authorised task and relevant roadmap acceptance criteria.
2. Inspect existing code and documentation before changing anything.
3. Implement the smallest complete increment.
4. Run the application and keep local preview available where possible.
5. Run relevant type checks, linting, tests and build checks.
6. Report exactly what changed, files affected, commands run and actual results.
7. Give the project owner the local URL and clear inspection/test instructions.
8. Update relevant documentation and `docs/phase-status.md`.
9. Stop at the authorised checkpoint and wait for the owner's inspection and approval before proceeding.

Do not claim a phase is complete merely because its interface exists. Acceptance requires working behaviour, persistence where required, validation, access control, relevant tests, visual inspection and explicit owner approval.

## Approved technical boundaries

- Application: Next.js App Router with TypeScript.
- Styling: Tailwind CSS.
- Database: Supabase PostgreSQL.
- Authentication: Supabase Auth.
- Hosting: Vercel.
- Map data: OpenStreetMap, rendered with a compatible Leaflet implementation.
- Architecture: one Next.js modular monolith connected to Supabase.
- Use server-side operations for privileged actions and PostgreSQL Row Level Security (RLS) for data protection.
- The Supabase service-role key must remain server-only and must never be used in client components.
- No separate Python backend, microservices, Docker, Redis, payment gateway, paid traffic API, paid map subscription, paid SMS service, CCTV integration, ANPR, individual-vehicle GPS tracking or AI traffic detection in this MVP.

OpenStreetMap supplies map data; it does not supply verified live traffic speeds or real-time congestion for this project. Current traffic conditions must be based on valid officer-submitted observations.

## Data integrity and business rules

- Use version-controlled database migrations for schema changes. Do not make undocumented manual schema changes.
- Preserve relational integrity with appropriate primary keys, foreign keys, unique constraints, check constraints and indexes.
- Traffic reports must have server-generated submission timestamps and persisted validity/expiry information.
- Expired reports must not influence current road conditions but must remain available for historical reporting.
- The latest valid report determines a road's current condition. If no valid report exists, show **Unknown**.
- A ticket must preserve the fine amount applicable at issuance.
- MVP payment is full and one-time per ticket. Payment creation and ticket status update must be atomic.
- Issued tickets must not be silently deleted. Cancellation requires administrator permission, a reason and an audit record.
- Audit records must not be editable by ordinary application users.
- Vehicle registration numbers must be normalised consistently before uniqueness checks.
- Use exact numeric database types for money, not floating-point arithmetic.

## Code and repository discipline

- Follow `docs/engineering-standard.md`.
- Keep modules cohesive and components small and reusable.
- Keep business logic outside presentation components.
- Separate database access from UI rendering.
- Use shared validation schemas and explicit TypeScript types.
- Avoid duplicated business rules, oversized files, circular dependencies and speculative abstractions.
- Keep changes focused; do not rewrite unrelated working code.
- Update tests and documentation when behaviour changes.
- Make meaningful, scoped Git commits.

## Phase control

At the start of a task, read `docs/phase-status.md` and confirm the currently authorised phase. If the phase is not explicitly authorised or its predecessor has not been approved, do not proceed. Record blockers honestly.

A phase may be marked **Ready for owner review**, but only the project owner can mark it **Approved**. Codex must never self-approve a phase.

Before beginning the next phase, verify that the preceding phase has explicit owner approval, record that approval, commit the completed phase locally, and confirm the working tree is clean. Do not begin the next phase until this commit gate is satisfied. This rule applies to all ten phases.

## Initial restriction

Until the project owner explicitly authorises Phase 1, do not initialise Next.js, install packages, create application code, configure Supabase or begin implementation. The current pre-implementation work is limited to establishing and reviewing the repository governance documents.
