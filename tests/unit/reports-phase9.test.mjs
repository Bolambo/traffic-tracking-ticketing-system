import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { parseOptionalUuid, parseReportDateRange, normalizeReportPage, normalizeReportSearch, parseEnum } from "../../src/modules/reports/utils/report-filters.ts";
import { canAccessReport } from "../../src/modules/reports/utils/report-access.ts";

const uuid = "76000000-0000-4000-8000-000000000001";

test("report date filters use inclusive Africa/Lagos calendar dates and reject malformed or reversed ranges", () => {
  const range = parseReportDateRange("2026-12-17", "2026-12-17");
  assert.equal(range.error, null);
  assert.equal(range.start, "2026-12-16T23:00:00.000Z");
  assert.equal(range.end, "2026-12-17T23:00:00.000Z");
  assert.ok(parseReportDateRange("2026-02-30", "2026-03-01").error);
  assert.ok(parseReportDateRange("2026-12-18", "2026-12-17").error);
  assert.ok(parseReportDateRange("2024-01-01", "2026-01-01").error);
});

test("report filter inputs narrow UUIDs, enums, search text and page numbers", () => {
  assert.equal(parseOptionalUuid(uuid), uuid);
  assert.equal(parseOptionalUuid("not-a-uuid"), undefined);
  assert.equal(parseOptionalUuid(""), null);
  assert.equal(parseEnum("heavy", ["free_flowing", "heavy"]), "heavy");
  assert.equal(parseEnum("invalid", ["heavy"]), undefined);
  assert.equal(normalizeReportSearch("  Oscar  "), "Oscar");
  assert.equal(normalizeReportSearch("x".repeat(130))?.length, 120);
  assert.equal(normalizeReportPage("0"), 1);
  assert.equal(normalizeReportPage("9"), 9);
});

test("reports preserve established role boundaries including Administrator-only audit access", () => {
  for (const kind of ["traffic", "incidents"]) {
    assert.equal(canAccessReport("administrator", kind), true);
    assert.equal(canAccessReport("traffic_officer", kind), true);
    assert.equal(canAccessReport("finance_officer", kind), false);
  }
  for (const role of ["administrator", "traffic_officer", "finance_officer"]) {
    assert.equal(canAccessReport(role, "tickets"), true);
  }
  assert.equal(canAccessReport("administrator", "payments"), true);
  assert.equal(canAccessReport("finance_officer", "payments"), true);
  assert.equal(canAccessReport("traffic_officer", "payments"), false);
  assert.equal(canAccessReport("administrator", "audit"), true);
  assert.equal(canAccessReport("finance_officer", "audit"), false);
  assert.equal(canAccessReport("traffic_officer", "audit"), false);
});

test("Phase 9 migration captures required events and guards report RPCs in PostgreSQL", async () => {
  const migration = await readFile(new URL("../../supabase/migrations/20261218000100_reports_and_audit.sql", import.meta.url), "utf8");
  for (const expected of [
    "activity_logs_action_history_index", "capture_phase9_activity", "traffic_reports_phase9_activity",
    "traffic_incidents_phase9_activity", "vehicles_phase9_activity", "offenders_phase9_activity",
    "violation_types_phase9_activity", "traffic_settings_phase9_activity", "account_deactivated",
    "account_role_changed", "configure_invited_profile", "p_user_id = v_actor",
    "search_traffic_observation_report", "get_incident_report_summary",
    "search_ticket_report", "get_ticket_report_summary", "get_ticket_report_breakdown",
    "search_payment_report", "get_payment_report_summary", "get_payment_report_breakdown",
    "search_activity_logs", "get_report_filter_options", "public.is_active_administrator()",
  ]) assert.ok(migration.includes(expected), `migration is missing ${expected}`);
  assert.match(migration, /auth_user\.invited_at is not null/i);
  assert.match(migration, /from auth\.users as auth_user[\s\S]*?for update/i);
  assert.match(migration, /v_invited_at is null/i);
  assert.match(migration, /lower\(v_auth_email\) is distinct from v_email/i);
  assert.match(migration, /invitation_profile_configured_at = statement_timestamp\(\)/i);
  assert.match(migration, /v_configured_at is not null/i);
  assert.match(migration, /v_full_name text[\s\S]*?not between 2 and 120/i);
  assert.match(migration, /alter table public\.profiles disable trigger profiles_set_updated_at[\s\S]*?update public\.profiles as profile[\s\S]*?enable trigger profiles_set_updated_at/i);
  assert.match(migration, /ticket\.status\s*<>\s*'cancelled'[\s\S]*payment\.paid_at/is);
  const paymentSummary = migration.match(/create function public\.get_payment_report_summary\([\s\S]*?\n\$\$;/i)?.[0];
  assert.ok(paymentSummary, "payment summary RPC is present");
  const paymentCountQuery = paymentSummary.match(/\(select count\(\*\)::bigint[\s\S]*?\),\s*\(select coalesce\(sum\(payment\.amount\),0\)::numeric/i)?.[0];
  const revenueQuery = paymentSummary.match(/\(select coalesce\(sum\(payment\.amount\),0\)::numeric[\s\S]*?\),\s*\(select coalesce\(sum\(ticket\.fine_amount_snapshot/i)?.[0];
  assert.ok(paymentCountQuery && revenueQuery, "payment count and revenue use separate subqueries");
  assert.doesNotMatch(paymentCountQuery, /ticket\.status\s*<>\s*'cancelled'/i, "cancelled-ticket payment rows remain in recorded-payment counts");
  assert.match(revenueQuery, /ticket\.status\s*<>\s*'cancelled'/i, "cancelled-ticket payment rows are excluded from revenue");
  assert.match(migration, /revoke all on function public\.search_activity_logs[\s\S]*grant execute on function public\.search_activity_logs[\s\S]*to authenticated/is);
  assert.match(migration.trim(), /commit;$/i);
  assert.doesNotMatch(migration, /drop\s+(table|schema|database)|truncate|delete\s+from/i);
});

test("Phase 9 search RPC follow-up qualifies the ambiguous profile id without changing query behavior", async () => {
  const [originalMigration, correctionMigration, permissionTest] = await Promise.all([
    readFile(new URL("../../supabase/migrations/20261218000100_reports_and_audit.sql", import.meta.url), "utf8"),
    readFile(new URL("../../supabase/migrations/20261218000200_fix_report_search_ambiguous_profile_id.sql", import.meta.url), "utf8"),
    readFile(new URL("../../supabase/tests/reports_and_audit_check.sql", import.meta.url), "utf8"),
  ]);

  const extractFunction = (sql, name) => sql.match(new RegExp(
    `create(?:\\s+or\\s+replace)?\\s+function\\s+public\\.${name}\\([\\s\\S]*?\\n\\$\\$;`,
    "i",
  ))?.[0];
  const normalizeCorrection = (definition) => definition
    .replace(/^create or replace function/i, "create function")
    .replace(
      /select profile\.role into v_role\s+from public\.profiles as profile\s+where profile\.id = \(select auth\.uid\(\)\) and profile\.is_active;/i,
      "select role into v_role from public.profiles where id = (select auth.uid()) and is_active;",
    );

  for (const name of ["search_ticket_report", "search_payment_report"]) {
    const original = extractFunction(originalMigration, name);
    const corrected = extractFunction(correctionMigration, name);
    assert.ok(original, `original ${name} definition is present`);
    assert.ok(corrected, `corrected ${name} definition is present`);
    assert.match(corrected, /from public\.profiles as profile\s+where profile\.id = \(select auth\.uid\(\)\)/i);
    assert.equal(normalizeCorrection(corrected), original, `${name} changes only the ambiguous profile lookup`);
    assert.match(permissionTest, new RegExp(`public\\.${name}\\s*\\(`), `${name} is exercised by the rollback-only permission test`);
  }

  assert.match(correctionMigration.trim(), /commit;$/i);
  assert.doesNotMatch(correctionMigration, /drop\s+(table|schema|database)|truncate|delete\s+from/i);
});

test("Phase 9 database permission test is fixture-guarded and rolls back its transaction", async () => {
  const sql = await readFile(new URL("../../supabase/tests/reports_and_audit_check.sql", import.meta.url), "utf8");
  assert.match(sql, /phase9-report-admin@example\.test/i);
  assert.match(sql, /A Phase 9 report fixture already exists/i);
  assert.match(sql, /invited_at/);
  assert.match(sql, /non-invited Auth users cannot use invitation setup/i);
  assert.match(sql, /invitation setup requires an existing Auth user/i);
  assert.match(sql, /78000000-0000-4000-8000-000000000005/);
  assert.match(sql, /is_active=true/);
  assert.match(sql, /search_traffic_observation_report\(p_page=>1,p_page_size=>20\)/);
  assert.match(sql, /update_managed_profile\('78000000-0000-4000-8000-000000000004','finance_officer',false\)/);
  assert.match(sql, /p_action=>'ticket_issued'/);
  assert.match(sql, /p_action=>'ticket_cancelled'/);
  assert.match(sql, /p_action=>'account_deactivated'/);
  assert.match(sql, /details->>'previous_is_active'='true'[\s\S]*?details->>'new_is_active'='false'/);
  assert.match(sql, /active Traffic Officers cannot configure invited profiles/i);
  assert.match(sql, /active Finance Officers cannot configure invited profiles/i);
  assert.match(sql, /role='traffic_officer'::public\.app_role and is_active/);
  assert.match(sql, /role='finance_officer'::public\.app_role and is_active/);
  assert.match(sql, /row\(profile\.full_name,profile\.email,profile\.phone,profile\.role,profile\.is_active,[\s\S]*?is not distinct from row\(v_profile_before\.full_name/);
  assert.match(sql, /Traffic Officer denial changed the target profile/);
  assert.match(sql, /Finance Officer denial changed the target profile/);
  assert.match(sql, /Traffic Officer denial created an account_created audit event/);
  assert.match(sql, /Finance Officer denial created an account_created audit event/);
  assert.match(sql, /p_action=>'account_created'/);
  assert.match(sql, /search_activity_logs/i);
  assert.match(sql, /select payment_count from public\.get_payment_report_summary/i);
  assert.match(sql, /Administrators cannot reconfigure their own profile/i);
  assert.match(sql, /rollback;\s*$/i);
  assert.doesNotMatch(sql, /truncate|drop\s+(table|schema|database)/i);
});

test("report and audit routes enforce the approved active-role access map server-side", async () => {
  const files = [
    "../../src/app/(dashboard)/reports/traffic/page.tsx",
    "../../src/app/(dashboard)/reports/incidents/page.tsx",
    "../../src/app/(dashboard)/reports/tickets/page.tsx",
    "../../src/app/(dashboard)/reports/payments/page.tsx",
    "../../src/app/(dashboard)/audit/page.tsx",
  ];
  const pages = await Promise.all(files.map((path) => readFile(new URL(path, import.meta.url), "utf8")));
  for (const page of pages) assert.match(page, /requireReportAccess\(/);
  assert.match(pages[0], /requireReportAccess\("traffic"\)/);
  assert.match(pages[1], /requireReportAccess\("incidents"\)/);
  assert.match(pages[2], /requireReportAccess\("tickets"\)/);
  assert.match(pages[3], /requireReportAccess\("payments"\)/);
  assert.match(pages[4], /requireReportAccess\("audit"\)/);
});

test("ticket and payment trend pages provide accessible native bar views alongside exact detail rows", async () => {
  const [component, tickets, payments] = await Promise.all([
    readFile(new URL("../../src/modules/reports/components/report-parts.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(dashboard)/reports/tickets/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(dashboard)/reports/payments/page.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(component, /export function ReportTrendBars/);
  assert.match(component, /slice\(-30\)/);
  assert.match(component, /aria-hidden="true"/);
  assert.match(tickets, /ReportTrendBars[\s\S]*?metric="count"/);
  assert.match(payments, /ReportTrendBars[\s\S]*?metric="amount"/);
  assert.match(tickets, /Fine snapshots/);
  assert.match(payments, /Collected/);
});
