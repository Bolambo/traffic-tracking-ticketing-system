# Traffic Tracking and Ticket System user guide

## Sign in and navigation

Open the owner-provided production application at `https://traffic-tracking-ticketing-system.vercel.app` (or the approved local URL) and sign in at `/login` with an administrator-provisioned account. Navigation reflects the account role. On mobile and tablet, use the menu button to open role-specific navigation; Escape closes the menu. Use **Sign out** to end the session. Inactive accounts cannot continue into protected pages; contact an Administrator to confirm account status.

Public registration is disabled. Accounts are invited and managed by an Administrator.

## Administrator

1. **Overview:** Open `/dashboard` to review saved roads, current conditions, freshness, incidents, tickets and permitted payment summaries. Empty or unavailable sections are labelled; do not interpret unavailable data as zero.
2. **Roads:** Open `/roads` to search and manage monitored locations. Use `/roads/new` to add a road with verified coordinates; use the road detail page to edit, activate/deactivate and view observations. Only saved records are shown.
3. **Traffic settings:** Open `/settings/traffic` to set the default validity for future reports (1–1,440 minutes). Existing reports keep their saved validity. The initial default is 30 minutes.
4. **Incidents:** Use `/incidents`, `/incidents/new`, and `/incidents/history` to manage incident records, inspect evidence and resolve active incidents. Incidents do not automatically change road conditions.
5. **Vehicle and offender registries:** Search `/vehicles` and `/offenders`; use their new and detail pages to register or update records. Registration numbers are normalized and duplicates are prevented.
6. **Violations:** Use `/violations` to manage active categories and illustrative fine values. Configured values are not represented as official government penalties.
7. **Tickets:** Use `/tickets` to search or inspect tickets and `/tickets/new` to issue one. Cancellation is Administrator-only and requires a reason; tickets remain in history.
8. **Payments:** Use `/payments` to view payment history and `/payments/new` to record an authorized full payment. The database records the payment and changes ticket status atomically. Receipts are available from payment details and can be printed.
9. **Reports and audit:** Use `/reports` to navigate traffic, incident, ticket and payment reports. `/audit` is Administrator-only. Apply available date and record filters; reports are based on stored data.
10. **Accounts:** Use `/users` to invite users and manage roles or activation. Do not delete users for routine account management; deactivate them instead.

## Traffic Officer

- Open `/dashboard` and `/roads` to review accessible current road conditions and freshness.
- Open a road detail page to submit a Free-flowing, Moderate, Heavy or Blocked observation with an optional note. The server supplies reporter identity, timestamp, validity snapshot and expiry.
- Use `/incidents` to view permitted incidents, `/incidents/new` to report an incident on an active road, and the detail page to resolve incidents you reported. Administrators can view and resolve all incidents.
- Use `/vehicles` and `/offenders` to search records, create records and update only records you created.
- Use `/tickets` and `/tickets/new` to search and issue tickets. An offender must be explicitly selected even when a vehicle has an associated offender.
- Use permitted traffic, incident and ticket reports. Payments and audit history are restricted.

## Finance Officer

- Use `/tickets` to search and view tickets.
- Use `/payments` and `/payments/new` to find an unpaid ticket, verify the full amount, record one manual payment, and review/print the receipt.
- Use `/reports` for ticket and payment reports.
- Vehicle/offender registries, roads, traffic/incident operations and audit history are restricted.

## Safe operating reminders

- Road conditions are officer observations, not measured live traffic data.
- Use only known, authorized road coordinates and real operational observations in normal use.
- Use clearly labelled synthetic records only in an owner-approved demonstration environment.
- Payments are manually recorded; the system has no payment gateway.
- If a page reports unavailable data, follow its message or contact an Administrator rather than entering invented information.
