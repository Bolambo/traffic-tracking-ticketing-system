import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { canCancelTickets, canIssueTickets, canReadTickets } from "../../src/modules/tickets/utils/ticket-access.ts";
import { parseLagosDateTime, parseTicketStatus, validateTicketIssueInput } from "../../src/modules/tickets/schemas/ticket-input.ts";

const ids = {
  offenderId: "72000000-0000-4000-8000-000000000001",
  vehicleId: "72000000-0000-4000-8000-000000000002",
  violationTypeId: "72000000-0000-4000-8000-000000000003",
  roadId: "72000000-0000-4000-8000-000000000004",
};

test("ticket role rules allow read for all active roles, issue for Admin and Traffic, and cancel only for Admin", () => {
  for (const role of ["administrator", "traffic_officer", "finance_officer"]) assert.equal(canReadTickets(role), true);
  assert.equal(canIssueTickets("administrator"), true);
  assert.equal(canIssueTickets("traffic_officer"), true);
  assert.equal(canIssueTickets("finance_officer"), false);
  assert.equal(canCancelTickets("administrator"), true);
  assert.equal(canCancelTickets("traffic_officer"), false);
  assert.equal(canCancelTickets("finance_officer"), false);
});

test("ticket issue validation requires separately selected offender, vehicle, violation, road, occurrence time and description", () => {
  const result = validateTicketIssueInput({ ...ids, occurredAt: "2026-12-17T13:10", description: "Observed violation" });
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.offenderId, ids.offenderId);
    assert.equal(result.data.vehicleId, ids.vehicleId);
    assert.equal(result.data.occurredAt, "2026-12-17T12:10:00.000Z");
  }
});

test("ticket occurrence parsing rejects impossible dates and malformed local times", () => {
  assert.equal(parseLagosDateTime("2026-02-30T12:00"), null);
  assert.equal(parseLagosDateTime("2026-12-17 12:00"), null);
  assert.equal(parseLagosDateTime(""), null);
});

test("ticket inputs reject missing ids, blank descriptions and overlong descriptions", () => {
  assert.equal(validateTicketIssueInput({ ...ids, offenderId: "", occurredAt: "2026-12-17T13:10", description: "x" }).success, false);
  assert.equal(validateTicketIssueInput({ ...ids, occurredAt: "2026-12-17T13:10", description: "  " }).success, false);
  assert.equal(validateTicketIssueInput({ ...ids, occurredAt: "2026-12-17T13:10", description: "x".repeat(2001) }).success, false);
});

test("ticket status filter accepts only existing database statuses", () => {
  assert.equal(parseTicketStatus("unpaid"), "unpaid");
  assert.equal(parseTicketStatus("paid"), "paid");
  assert.equal(parseTicketStatus("cancelled"), "cancelled");
  assert.equal(parseTicketStatus("pending"), null);
});

test("ticket interface uses trusted database RPCs for issue, details and cancellation", async () => {
  const [action, lookupAction, authorization, issuePage, detailPage, migration, readTest] = await Promise.all([
    readFile(new URL("../../src/modules/tickets/actions/tickets.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/tickets/actions/ticket-lookups.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/tickets/services/ticket-authorization.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(dashboard)/tickets/new/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(dashboard)/tickets/[ticketId]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../supabase/migrations/20261217000100_add_ticket_read_functions.sql", import.meta.url), "utf8"),
    readFile(new URL("../../supabase/tests/ticket_read_functions_check.sql", import.meta.url), "utf8"),
  ]);
  assert.match(action, /rpc\("issue_traffic_ticket"/);
  assert.match(action, /rpc\("cancel_traffic_ticket"/);
  assert.match(action, /requireTicketIssueAccess/);
  assert.match(action, /requireTicketCancellationAccess/);
  assert.match(lookupAction, /requireTicketIssueAccess/);
  assert.match(authorization, /requireActiveProfile/);
  assert.match(issuePage, /requireTicketIssueAccess/);
  assert.match(detailPage, /requireTicketReadAccess/);
  assert.match(migration, /security definer[\s\S]*set search_path = ''/i);
  assert.match(migration, /grant execute on function public\.get_active_ticket_violations\(text\) to authenticated/i);
  assert.match(migration, /grant execute on function public\.search_traffic_tickets[\s\S]*to authenticated/i);
  assert.doesNotMatch(migration, /execute\s+(?:format|v_)/i);
  assert.match(readTest, /set local role anon/i);
  assert.match(readTest, /has_function_privilege\('service_role'/i);
  assert.match(readTest, /rejects invalid page numbers/i);
  assert.match(readTest, /raise notice 'PASS: Finance Officer can view tickets but cannot access issuance options'/);
  assert.match(readTest, /rollback;\s*$/i);
});

test("ticket read migration preserves table RLS and exposes only fixed role-checked reads", async () => {
  const migration = await readFile(new URL("../../supabase/migrations/20261217000100_add_ticket_read_functions.sql", import.meta.url), "utf8");
  assert.doesNotMatch(migration, /alter\s+table|create\s+policy|grant\s+(?:all|select|insert|update|delete)\s+on\s+table/i);
  assert.match(migration, /role in \('administrator'::public\.app_role, 'traffic_officer'::public\.app_role\)/i);
  assert.match(migration, /'finance_officer'::public\.app_role/i);
  assert.match(migration, /profile\.is_active/i);
  assert.match(migration, /ticket\.violation_name_snapshot/i);
  assert.match(migration, /ticket\.fine_amount_snapshot/i);
});

test("ticket presentation includes print instructions, snapshots, issuer and persistent cancellation reason", async () => {
  const document = await readFile(new URL("../../src/modules/tickets/components/ticket-document.tsx", import.meta.url), "utf8");
  const detail = await readFile(new URL("../../src/app/(dashboard)/tickets/[ticketId]/page.tsx", import.meta.url), "utf8");
  assert.match(document, /ticket_reference/);
  assert.match(document, /fine_amount_snapshot/);
  assert.match(document, /issuing_officer_name/);
  assert.match(document, /authorized channel/);
  assert.match(detail, /TicketCancelForm/);
});

test("ticket issue review requires an explicit offender selection independent of vehicle association", async () => {
  const form = await readFile(new URL("../../src/modules/tickets/components/ticket-issue-form.tsx", import.meta.url), "utf8");
  assert.match(form, /key: "offender"/);
  assert.match(form, /name="offenderId"/);
  assert.match(form, /Review ticket/);
  assert.match(form, /Issue ticket/);
});

test("ticket issue form prevents duplicate submissions while the first request is pending", async () => {
  const form = await readFile(new URL("../../src/modules/tickets/components/ticket-issue-form.tsx", import.meta.url), "utf8");
  assert.match(form, /submissionInFlight = useRef\(false\)/);
  assert.match(form, /if \(submissionInFlight\.current\)\s*\{\s*event\.preventDefault\(\)/);
  assert.match(form, /submissionInFlight\.current = true/);
  assert.match(form, /if \(!pending\) submissionInFlight\.current = false/);
  assert.match(form, /disabled=\{pending\}/);
});
