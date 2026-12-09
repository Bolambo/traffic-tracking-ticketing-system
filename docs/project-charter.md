# Project Charter

## Project identity

**Name:** Traffic Tracking and Ticketing Implementation System  
**Type:** Academic demonstration / MVP  
**Demonstration location:** Enugu, Enugu State, Nigeria  
**Target delivery:** Two days  
**Project owner:** Repository owner  
**Implementation agent:** Codex, working under owner direction

## Purpose

Build a web-based system that brings together two related traffic-administration capabilities:

1. Monitoring road movement conditions through manual traffic observations submitted by authorised officers.
2. Recording traffic violations, issuing electronic tickets, recording payments and producing operational and financial reports.

The system is intended to demonstrate an integrated traffic monitoring and ticketing workflow in a controlled academic setting.

## Objectives

- Provide a central dashboard where traffic monitoring is the primary view.
- Maintain a register of monitored roads and junctions in Enugu.
- Let officers submit road-condition observations and incident reports.
- Calculate current road conditions from valid reports and prevent expired observations from misleading users.
- Preserve reports for historical traffic analysis.
- Register vehicles and offenders.
- Configure violation categories and illustrative fine values.
- Issue uniquely referenced, printable electronic tickets.
- Allow finance users to record full payments and print receipts.
- Provide role-controlled administration, reporting and audit history.
- Deliver a working local and online MVP for demonstration.

## Users

- **Administrator:** full configuration and administrative access.
- **Traffic Officer:** traffic reports, incidents, vehicle/offender registration and ticket issuance.
- **Finance Officer:** payment recording, receipts and financial reporting.

## In scope

The approved scope is defined in detail in `implementation-roadmap.md`. It includes authentication, road management, manual traffic reporting, observation freshness/expiry, incidents, vehicles, offenders, violations, ticket issuance, manual payment records, receipts, reporting, audit logs, local preview and Vercel deployment.

## Out of scope

- GPS tracking of individual vehicles.
- Automatic speed measurement or sensor-based traffic detection.
- ANPR and CCTV integration.
- AI traffic detection.
- Paid traffic APIs or paid mapping subscriptions.
- Payment gateway integration.
- SMS subscription integration.
- Native mobile application.
- Microservices, separate Python backend, Docker or Redis.
- Integration with official government enforcement systems.
- Claims that sample fines are official government penalties.

## Data integrity principles

- Current traffic conditions use only valid officer-submitted reports.
- Expired observations do not influence current conditions.
- Historical reports are retained.
- Unknown is shown when no valid observation exists.
- Demo data is clearly identified.
- Tickets preserve their fine amount at issuance.
- Payment recording and ticket status update are atomic.
- Important actions are attributable to an authenticated user and audited.

## Success criteria

Success is determined by the completion checklist and phase acceptance criteria in the governing roadmap. A visually attractive interface alone is insufficient; the core workflows must work, persist data, enforce permissions and pass their relevant tests.

## Constraints and assumptions

- Two-day academic delivery target.
- No paid external API or service dependency.
- Supabase provides database and authentication.
- OpenStreetMap provides map data only, not verified current traffic conditions.
- Officers submit reports whenever they observe a meaningful condition change.
- Demonstration geography is Enugu.
- All time handling must be consistent with Africa/Lagos for presentation and reporting; store timestamps in a timezone-safe database representation.

## Project authority

The project owner approves scope, material architecture decisions, phase completion and changes to this charter or roadmap. Codex implements only authorised work. The roadmap and project instructions in this repository are the permanent source of truth.
