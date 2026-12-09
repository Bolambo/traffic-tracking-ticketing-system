# Traffic Tracking and Ticketing Implementation System

A web-based platform for traffic monitoring, incident reporting, and electronic traffic ticketing.

## Project overview

The system is an academic demonstration MVP using Enugu, Enugu State, Nigeria, as its demonstration environment. It combines officer-submitted road-condition observations with electronic violation ticketing, manual payment recording and administrative reporting.

Traffic conditions are calculated from valid officer-submitted reports. OpenStreetMap is used for map data only; it is not treated as a live traffic-data feed.

## Project governance

This repository is governed by the following documents:

- [Codex project instructions](AGENTS.md)
- [Implementation roadmap — Version 1.0](docs/implementation-roadmap.md)
- [Project charter](docs/project-charter.md)
- [Engineering and maintainability standard](docs/engineering-standard.md)
- [Phase status and approval register](docs/phase-status.md)
- [Architecture and scope decision log](docs/decision-log.md)

Read these documents before beginning implementation. The roadmap controls phase sequence and project scope. The engineering standard controls implementation quality. The project owner approves phase completion and material changes.

## Approved technology stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase PostgreSQL and Supabase Auth
- OpenStreetMap with Leaflet-compatible map rendering
- Vercel
- Git and GitHub

## Current status

Governance documentation is prepared for repository installation. Application implementation has not started. Do not begin a phase without explicit project-owner authorisation.

## Security

Never commit real `.env` files, API keys, passwords, Supabase service-role credentials or other secrets. Use `.env.example` with placeholder values only.

## Scope limitations

The MVP does not provide automatic vehicle GPS tracking, sensor-based traffic measurement, ANPR, CCTV integration, guaranteed live traffic feeds, payment gateway processing or integration with official government enforcement systems. Demo fine values are not official penalties.
