import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const migration = readFileSync(
  new URL("../../supabase/migrations/20261216000100_create_tickets_and_activity_logs.sql", import.meta.url),
  "utf8",
);
const sqlTest = readFileSync(
  new URL("../../supabase/tests/tickets_check.sql", import.meta.url),
  "utf8",
);
const databaseTypes = readFileSync(new URL("../../src/types/database.ts", import.meta.url), "utf8");

test("ticket schema preserves explicit relationships, money snapshots, status and immutable references", () => {
  for (const pattern of [
    /create type public\.ticket_status[\s\S]*?'unpaid'[\s\S]*?'paid'[\s\S]*?'cancelled'/i,
    /ticket_reference text not null unique/i,
    /ticket_reference ~ '\^OSCAR-\[0-9\]\{8\}-\[1-9\]\[0-9\]\*\$'/i,
    /fine_amount_snapshot numeric\(12,\s*2\) not null/i,
    /references public\.offenders \(id\) on delete restrict/i,
    /references public\.vehicles \(id\) on delete restrict/i,
    /references public\.violation_types \(id\) on delete restrict/i,
    /references public\.roads \(id\) on delete restrict/i,
    /issuing_officer_id uuid not null references auth\.users \(id\) on delete restrict/i,
    /constraint tickets_cancellation_fields_match_status check/i,
    /new\.ticket_reference is distinct from old\.ticket_reference/i,
    /issued tickets cannot be deleted/i,
  ]) assert.match(migration, pattern);
});

test("ticket reference generation is database-side, sequence-backed, UTC-dated, and not client supplied", () => {
  assert.match(migration, /create sequence public\.ticket_reference_sequence[\s\S]*?no cycle/i);
  assert.match(migration, /to_char\(v_issued_at at time zone 'UTC', 'YYYYMMDD'\)/i);
  assert.match(migration, /nextval\('public\.ticket_reference_sequence'::regclass\)/i);
  assert.doesNotMatch(migration.slice(migration.indexOf("create function public.issue_traffic_ticket"), migration.indexOf("create function public.cancel_traffic_ticket")), /p_ticket_reference|p_issued_at|p_issuing_officer_id/i);
  assert.match(migration, /create unique index|ticket_reference text not null unique/i);
});

test("ticket RPCs authorize active roles and snapshot data without client-controlled identities", () => {
  const issue = migration.slice(migration.indexOf("create function public.issue_traffic_ticket"), migration.indexOf("revoke all on function public.issue_traffic_ticket"));
  const cancel = migration.slice(migration.indexOf("create function public.cancel_traffic_ticket"), migration.indexOf("revoke all on function public.cancel_traffic_ticket"));
  assert.match(issue, /security definer/i);
  assert.match(issue, /profile\.role in \('administrator'::public\.app_role, 'traffic_officer'::public\.app_role\)/i);
  assert.match(issue, /profile\.is_active[\s\S]*?for share/i);
  assert.match(issue, /where violation\.id = p_violation_type_id[\s\S]*?and violation\.is_active[\s\S]*?for share/i);
  assert.match(issue, /v_actor_id[\s\S]*?v_issued_at[\s\S]*?'unpaid'/i);
  assert.match(issue, /p_offender_id[\s\S]*?p_vehicle_id/);
  assert.match(cancel, /profile\.role = 'administrator'::public\.app_role[\s\S]*?profile\.is_active[\s\S]*?for share/i);
  assert.match(cancel, /nullif\(btrim\(p_reason[\s\S]*?length\(v_reason\) > 2000/i);
  assert.match(migration, /grant execute on function public\.issue_traffic_ticket[\s\S]*?to authenticated/i);
  assert.match(migration, /grant execute on function public\.cancel_traffic_ticket[\s\S]*?to authenticated/i);
});

test("ticket and audit tables use least-privilege RLS and append-only audit history", () => {
  assert.match(migration, /alter table public\.tickets enable row level security/i);
  assert.match(migration, /using \(\(select public\.has_active_profile\(\)\)\)/i);
  assert.match(migration, /revoke all on table public\.tickets, public\.activity_logs from public, anon, authenticated, service_role/i);
  assert.match(migration, /grant select on table public\.tickets to authenticated/i);
  assert.match(migration, /create trigger activity_logs_prevent_mutation[\s\S]*?before update or delete/i);
  assert.match(migration, /create index activity_logs_entity_history_index/i);
  assert.match(databaseTypes, /export type TicketStatus = "unpaid" \| "paid" \| "cancelled"/);
  assert.match(databaseTypes, /issue_traffic_ticket:/);
  assert.match(databaseTypes, /cancel_traffic_ticket:/);
});

test("ticket SQL permission test guards fixtures, targets test IDs, and rolls back", () => {
  const fixtureGuard = sqlTest.indexOf("A Phase 7 ticket fixture already exists");
  const firstFixtureWrite = sqlTest.indexOf("insert into auth.users");
  assert.ok(fixtureGuard >= 0 && fixtureGuard < firstFixtureWrite);
  assert.match(sqlTest.trim(), /rollback;\s*$/i);
  assert.doesNotMatch(sqlTest, /\btruncate\b|\bdrop\s+(table|schema|database)\b/i);
  assert.match(sqlTest, /current_setting\('test\.ticket_admin_id'\)/);
  assert.match(sqlTest, /current_setting\('test\.ticket_officer_id'\)/);
  assert.match(sqlTest, /sequence values do not/i);
});

test("ticket SQL permission test covers active, inactive and anonymous access plus history rules", () => {
  for (const assertion of [
    "active Administrator",
    "Traffic Officers may issue and view tickets but cannot cancel them",
    "Finance Officers can view, but cannot issue tickets",
    "inactive users cannot view or issue tickets",
    "unauthenticated users cannot read tickets",
    "unauthenticated users cannot cancel tickets",
    "blank violation descriptions are rejected",
    "nonexistent vehicle relationships are rejected",
    "nonexistent offender relationships are rejected",
    "nonexistent violation relationships are rejected",
    "violation name and fine edits preserve existing ticket snapshots",
    "cancellation requires a nonblank reason",
    "ticket audit preserves reference, action, actor, server time, snapshots and cancellation reason",
  ]) assert.ok(sqlTest.includes(assertion), `missing SQL permission assertion: ${assertion}`);
});
