# Engineering, Architecture and Code Maintainability Standard

**Applies to:** Every implementation phase in this repository  
**Status:** Mandatory project standard  
**Architecture:** Next.js modular monolith with Supabase PostgreSQL

This standard translates the project's maintainability, data-structuring and system-design requirements into enforceable implementation rules. It applies alongside `AGENTS.md` and the governing roadmap.

## 1. Engineering principles

1. Design for correctness, clarity and maintainability before cleverness.
2. Keep the architecture proportionate to the two-day MVP.
3. Prefer explicit, readable code over unnecessary abstraction.
4. Separate responsibilities and business capabilities.
5. Keep data integrity in the database as well as the application.
6. Validate untrusted input at system boundaries.
7. Enforce permissions on the server and database.
8. Test business rules, not only visual components.
9. Document decisions that materially affect future work.
10. Do not introduce complexity without a concrete requirement.

## 2. Architecture boundaries

Use one Next.js App Router application organised as a modular monolith.

- App Router pages and layouts compose screens and route boundaries.
- Business modules own feature-specific components, schemas, services and queries.
- Shared components contain genuinely reusable UI primitives and application-wide layout.
- Shared libraries contain infrastructure integrations and cross-cutting utilities.
- Supabase is the approved database and authentication platform.
- PostgreSQL is the authority for relational integrity and transactional operations.

Do not introduce microservices, a second backend, queues, Redis, Docker or other infrastructure outside the roadmap.

## 3. Required code organisation

Use the approved starting structure in the roadmap. Within a module, use only the folders/files needed for that module. A typical module may contain:

```text
modules/
  tickets/
    components/
    schemas/
    services/
    queries/
    types/
    utils/
```

Responsibilities:

- `components`: feature-specific presentation and interaction.
- `schemas`: input and output validation schemas.
- `services`: business operations and orchestration.
- `queries`: read operations and database query composition.
- `types`: feature-specific types not generated elsewhere.
- `utils`: small feature-specific pure helpers.

Do not create empty folders or boilerplate layers without a real use. Avoid placing all application logic in App Router files or one generic utility file.

## 4. Separation of concerns

- UI components render information and collect user input.
- Route handlers/server actions or server-side services coordinate authorised operations.
- Business rules are implemented in reusable domain/service functions.
- Database access is isolated and typed.
- Validation is shared between relevant entry points where practical.
- Formatting and presentation helpers do not contain business rules.
- Client components must not receive secrets or privileged database clients.

Avoid database queries scattered throughout deeply nested visual components. Avoid duplicating the same business rule in a form, page and database helper.

## 5. TypeScript rules

- Use TypeScript throughout application code.
- Avoid `any`; if unavoidable at an external boundary, narrow and validate it immediately.
- Define explicit types for domain entities, service inputs and outputs.
- Prefer inferred types from validated schemas or generated database types where available.
- Handle nullable and optional fields deliberately.
- Avoid unsafe type assertions that conceal errors.
- Use clear, consistent naming.
- Do not suppress compiler errors merely to make a build pass.

## 6. Component and file maintainability

- Components should have one clear responsibility.
- Extract repeated UI into shared components only when reuse is real.
- Keep files focused and readable; split a file when it combines unrelated responsibilities or becomes difficult to review.
- Avoid arbitrary line-count rules when responsibility and readability provide a better signal.
- Avoid deeply nested conditional rendering and giant event handlers.
- Keep business calculations outside JSX.
- Prefer small pure functions for deterministic calculations.
- Keep forms accessible with labels, validation feedback and clear pending/success/error states.
- Do not build a generic framework for a single use case.

## 7. Naming and formatting

- Use descriptive names that express business meaning.
- Use consistent naming conventions across modules.
- Prefer names such as `calculateCurrentRoadCondition` over vague names such as `processData`.
- Avoid unexplained abbreviations.
- Keep formatting consistent with the repository's configured formatter/linter.
- Do not introduce competing formatting conventions.

## 8. Database and data modelling

- Design relational tables around clear entities and relationships.
- Use primary keys, foreign keys, unique constraints, check constraints and not-null constraints where appropriate.
- Add indexes for frequently searched, joined and filtered columns when justified.
- Normalise vehicle registration numbers consistently before uniqueness checks.
- Store monetary values using an appropriate exact numeric representation, not floating-point arithmetic.
- Preserve ticket fine snapshots at issuance.
- Preserve traffic report submission, observation, validity and expiry metadata.
- Use database transactions for operations that must succeed or fail together.
- Avoid duplicating derived values unless there is a documented performance or audit reason.
- Do not make undocumented manual schema changes.

All schema changes must be represented by ordered, version-controlled Supabase migrations. Seed scripts must use clearly marked demonstration data and must not overwrite real operational records.

## 9. Time and date handling

- Store timestamps in a timezone-safe form, normally PostgreSQL `timestamptz`.
- Treat server/database-generated submission and transaction timestamps as authoritative.
- Display dates in DD/MM/YYYY and local time in Africa/Lagos.
- Do not calculate report freshness using a browser-supplied clock as the authority.
- Traffic report expiry must be based on persisted server/database timestamps and the validity assigned to that report.
- Test expiry boundaries, including exactly-at-expiry behaviour.

## 10. Validation and error handling

- Validate all external input on the server.
- Client validation improves usability but does not replace server validation.
- Use shared schemas for consistent validation where appropriate.
- Return understandable messages without exposing secrets, SQL details or stack traces.
- Handle expected failures explicitly.
- Do not silently swallow errors.
- Log useful diagnostic context without logging passwords, tokens or private credentials.
- Prevent invalid state transitions at the service and database levels where possible.

## 11. Authentication and authorisation

- Use Supabase Auth for identity.
- Resolve the current user on the server for protected operations.
- Resolve role from trusted profile/database state, not client parameters.
- Apply PostgreSQL RLS to relevant tables.
- Check role and ownership at the server boundary for every privileged action.
- Never rely on hiding a button as permission enforcement.
- Keep the service-role key server-side only.
- Test both allowed and denied actions for each role.

## 12. Transactions and business invariants

Operations requiring atomicity must use a database transaction or a suitable PostgreSQL function.

In particular:

- Payment creation and ticket status update must succeed or fail together.
- A ticket may receive only one full payment in this MVP.
- Cancelled or already-paid tickets cannot be paid.
- Ticket cancellation requires administrator authority and a reason.
- Unique references must be protected by database constraints, not just application checks.
- A road's current condition must be derived only from valid reports; no valid report means Unknown.

## 13. Security and privacy

- Never commit secrets or real `.env` files.
- Maintain `.env.example` with placeholder values only.
- Use least privilege.
- Protect offender data through role and row-level access rules.
- Do not expose service-role credentials, private keys or privileged queries to the browser.
- Avoid unnecessary collection of personal information.
- Do not put personal data in URLs or logs unnecessarily.
- Treat uploaded evidence as untrusted input and validate type/size if uploads are implemented.

## 14. Testing standard

Every module must have tests appropriate to its risk and complexity.

- Unit tests for pure business rules and calculations.
- Integration tests for database-backed operations and access control.
- End-to-end tests for critical user workflows where feasible.

High-priority tested rules include traffic-report expiry, current-condition calculation, Unknown fallback, vehicle duplicate normalisation, ticket reference uniqueness, fine snapshots, role permissions, ticket cancellation and transactional payment integrity.

After changes, run relevant tests and type/lint/build checks that are available. Report commands and actual outcomes. Never claim tests passed when they were not run.

## 15. Git and change management

- Make small, meaningful commits.
- Keep each change focused on the authorised task.
- Do not commit generated secrets, local databases, build artifacts or unrelated files.
- Review changed files before committing.
- Keep migrations and documentation in the same change as the behaviour they define.
- Do not rewrite repository history or force-push without explicit approval.
- Record approved architecture or business-rule changes in `docs/decision-log.md`.

## 16. Documentation

Update the relevant documents when behaviour, schema, security, deployment or operating procedures change. At minimum, keep the roadmap, phase status, decision log and README accurate. Document environment variable names without publishing values.

## 17. Definition of implementation quality

A feature is not ready merely because the screen looks complete. It must have:

- Correct business behaviour.
- Validated inputs.
- Appropriate database persistence.
- Role and ownership enforcement.
- Useful loading, empty, success and error states.
- Tests for important rules.
- Maintainable code placement.
- Updated documentation.
- Visual inspection by the project owner.

## 18. Prohibited shortcuts

Do not use hardcoded operational statistics, fake successful responses, browser-only authorisation, client-side secrets, silent database schema changes, unvalidated data, duplicated business rules, giant catch-all files, unapproved dependencies or speculative architecture. Do not present demo records as real-world observations.
