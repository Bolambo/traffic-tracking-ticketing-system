# Academic demonstration sequence

## Before the demonstration

- Use the owner-approved demonstration deployment and authorized Administrator, Traffic Officer and Finance Officer accounts.
- Confirm the application is connected to the intended Supabase project and the account roles are active.
- Use only owner-approved, clearly synthetic demo roads and records. A demo observation must have its demo/source marker displayed. Do not present invented observations as Enugu live traffic.
- Confirm at least two approved demonstration roads with verified coordinates, an active road, a configured illustrative violation, and suitable demo vehicle/offender records. Do not create these in production without owner approval.
- If demonstrating expiry, set the Administrator's future-report validity to one minute, create a clearly identified demo observation, wait through the warning/expiry boundary, then restore the default to 30 minutes. Existing observations keep their snapshots.
- Use a demo ticket and payment flow only if the owner has designated a safe demonstration dataset; do not create unnecessary real financial records.

## Demonstration steps

1. Sign in as Administrator and show the dashboard and signed-in role.
2. Show saved monitored roads, coordinates and OpenStreetMap/Leaflet markers. Explain the map tile failure fallback.
3. Sign out and sign in as Traffic Officer. Submit a **Free-flowing** demo observation for one approved road.
4. Submit a **Heavy** demo observation for a second approved road. Return to the dashboard and show the changed current condition and the note/source/time.
5. Show Fresh and Becoming outdated states. Let the demo observation expire; show that current condition becomes Unknown while its report remains in historical records.
6. Create a demo incident with a clear type, description and verified road. Show it in Active Incidents and explain that it does not itself change road condition.
7. Register a synthetic demo vehicle and offender; demonstrate registration normalization/search and their explicit association.
8. As Administrator, show the configured violation and illustrative fine value. Explain that it is not an official fine schedule.
9. As Traffic Officer, select the demo vehicle, explicitly select the offender, select a violation and road, then issue a demo ticket. Show its generated reference, fine snapshot and Unpaid status.
10. Show the ticket detail and print preview.
11. Sign out and sign in as Finance Officer. Search for the same demo ticket and, only in the owner-approved demo dataset, record the full manual payment.
12. Show the Paid status, payment detail, history and receipt print preview.
13. Sign in as Administrator. Show ticket/payment/revenue reports, outstanding figures and audit events. Demonstrate role restrictions using direct route access only with authorized accounts.

## Accuracy and safety

Call synthetic records **demo data** on screen and in narration. Use no invented claim about real-time Enugu conditions, official government fines, or automatic enforcement. If prerequisites are unavailable, show empty states and explain the limitation rather than fabricate records.
