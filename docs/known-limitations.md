# Known limitations

## Approved product limitations

- Traffic conditions come from manual, authorized officer observations. OpenStreetMap provides map tiles and location context, not verified traffic speeds or guaranteed live congestion.
- Oscar does not track individual vehicles by GPS, measure speed automatically, use ANPR/CCTV or perform AI traffic detection.
- Current road condition is based on the latest valid officer report. Expired observations are excluded from current condition but retained in history. A road with no current valid report is Unknown.
- Incidents are independent records and do not automatically mark a road Blocked.
- Payments are recorded manually. No online gateway or government enforcement-system integration exists.
- Fine values are configured examples unless the project owner provides and approves authoritative values; the application does not certify them as official government penalties.
- The MVP is a web application; there is no native mobile application, SMS service or paid traffic feed.

## Operational/demo constraints

- Roads, users, violation categories and operational records are database-backed. The application does not preload fabricated roads or observations. Demonstration records must be explicitly identified as synthetic and used only in an owner-approved demonstration context.
- Production credentials and domain/redirect settings are managed by the owner through secure provider dashboards.
- Local unit tests run with Node's built-in runner. No external database integration or browser E2E framework is configured; rollback-only SQL tests are separate and must be run only using the established approved procedure.
- Phase 10 deployment is still in progress until the existing Vercel/GitHub connection, production environment variables, callback allowlist and live smoke checks are verified. No production URL is recorded yet.
