import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const migration = readFileSync(
  new URL("../../supabase/migrations/20261215000100_create_violation_types.sql", import.meta.url),
  "utf8",
);
const permissionTest = readFileSync(
  new URL("../../supabase/tests/violation_types_check.sql", import.meta.url),
  "utf8",
);

test("violation migration enforces normalized names, exact NGN amounts, and protected audit metadata", () => {
  assert.match(migration, /create table public\.violation_types/i);
  assert.match(migration, /numeric\(12,\s*2\) not null/i);
  assert.match(migration, /constraint violation_types_fine_amount_nonnegative check \(fine_amount >= 0\)/i);
  assert.match(migration, /create unique index violation_types_name_case_insensitive_unique\s+on public\.violation_types \(lower\(name\)\)/i);
  assert.match(migration, /new\.name = btrim\(new\.name/i);
  assert.match(migration, /new\.created_by = \(select auth\.uid\(\)\)/i);
  assert.match(migration, /new\.updated_by = \(select auth\.uid\(\)\)/i);
  assert.match(migration, /new\.created_by = old\.created_by/i);
  assert.match(migration, /new\.created_at = old\.created_at/i);
});

test("violation migration limits database access to active administrators without delete or metadata grants", () => {
  assert.match(migration, /alter table public\.violation_types enable row level security/i);
  assert.equal((migration.match(/public\.is_active_administrator\(\)/g) ?? []).length, 4);
  assert.match(migration, /grant insert \(name, description, fine_amount\)/i);
  assert.match(migration, /grant update \(name, description, fine_amount, is_active\)/i);
  assert.match(migration, /revoke all on table public\.violation_types from public, anon, authenticated, service_role/i);
  assert.doesNotMatch(migration, /grant\s+delete|for delete/i);
});

test("violation SQL permission test collision-checks fixtures and rolls the full transaction back", () => {
  const precheck = permissionTest.indexOf("A Phase 7 violation test fixture already exists");
  const firstWrite = permissionTest.indexOf("insert into auth.users");
  assert.ok(precheck >= 0 && precheck < firstWrite);
  assert.match(permissionTest.trim(), /rollback;\s*$/i);
  assert.doesNotMatch(permissionTest, /\btruncate\b|\bdrop\s+(table|schema|database)\b/i);
});

test("violation SQL permission test covers the approved roles and integrity boundaries", () => {
  const categoryCounts = [...permissionTest.matchAll(/select count\(\*\)\s+into v_count\s+from public\.violation_types([\s\S]*?);/gi)];
  assert.equal(categoryCounts.length, 1, "only the Administrator visibility check should count a violation row");
  assert.match(categoryCounts[0][1], /where id = v_violation_id/i);

  for (const assertion of [
    "active Administrator creates a category",
    "another active Administrator can edit fine configuration",
    "Traffic Officer cannot read or update violation configuration",
    "Traffic Officer read the test violation configuration",
    "Finance Officer cannot read or update violation configuration",
    "Finance Officer read the test violation configuration",
    "inactive Administrator cannot read or update violation configuration",
    "Inactive Administrator read the test violation configuration",
    "unauthenticated user cannot read violation configuration",
    "unauthenticated user cannot update violation configuration",
    "case-insensitive duplicate names",
    "and description is null",
    "negative fine amounts",
    "outside the configured precision",
    "authenticated user cannot supply creator metadata",
    "authenticated user cannot update audit metadata directly",
    "category lifecycle has no direct delete permission",
  ]) assert.ok(permissionTest.includes(assertion), `missing SQL permission assertion: ${assertion}`);
});
