# Known limitations

## Approved product limitations

- Traffic conditions come from manual, authorized officer observations. OpenStreetMap provides map tiles and location context, not verified traffic speeds or guaranteed live congestion.
- Traffic Tracking and Ticket System does not track individual vehicles by GPS, measure speed automatically, use ANPR/CCTV or perform AI traffic detection.
- Current road condition is based on the latest valid officer report. Expired observations are excluded from current condition but retained in history. A road with no current valid report is Unknown.
- Incidents are independent records and do not automatically mark a road Blocked.
- Payments are recorded manually. No online gateway or government enforcement-system integration exists.
- Fine values are configured examples unless the project owner provides and approves authoritative values; the application does not certify them as official government penalties.
- The MVP is a web application; there is no native mobile application, SMS service or paid traffic feed.

## Operational/demo constraints

- Roads, users, violation categories and operational records are database-backed. The application does not preload fabricated roads or observations. Demonstration records must be explicitly identified as synthetic and used only in an owner-approved demonstration context.
- Production credentials and domain/redirect settings are managed by the owner through secure provider dashboards.
- Local unit tests run with Node's built-in runner. No external database integration or browser E2E framework is configured; rollback-only SQL tests are separate and must be run only using the established approved procedure.
- Owner-provided production URL: `https://traffic-tracking-ticketing-system.vercel.app`. The owner reports that its existing Vercel/GitHub connection is working and has confirmed desktop/mobile visual acceptance. A read-only request in this execution failed DNS resolution (`curl` exit 6), so it does not establish whether the hosted site is up or down. Authenticated production role checks were not performed because authorized role sessions were unavailable; hosted-page availability and role behavior remain unverified here.
- No automated browser E2E runner is installed. Node unit tests check responsive-shell semantics and CSS contracts, but they do not replace rendered viewport checks at the requested phone, tablet and desktop widths.
