import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const sql = readFileSync(new URL("../../supabase/tests/vehicles_and_offenders_check.sql", import.meta.url), "utf8");

test("registry SQL permission test prechecks fixtures before writes and rolls back the full transaction", () => {
  const fixtureCheck = sql.indexOf("A Phase 6 registry test fixture already exists");
  const firstFixtureWrite = sql.indexOf("insert into auth.users");
  assert.ok(fixtureCheck >= 0 && fixtureCheck < firstFixtureWrite);
  assert.match(sql.trim(), /rollback;\s*$/i);
  assert.doesNotMatch(sql, /\btruncate\b|\bdrop\s+(table|schema|database)\b/i);
});

test("registry SQL precheck detects successful and expected-denial fixtures after an interrupted earlier run", () => {
  for (const fixture of [
    "Phase 6 Admin Registry Offender",
    "Phase 6 Officer One Registry Offender",
    "Phase 6 Officer Two Registry Offender",
    "Phase 6 Forged Offender Metadata",
    "Phase 6 Finance Must Be Denied",
    "Phase 6 Inactive Must Be Denied",
    "Phase 6 Anonymous Must Be Denied",
    "upper(registration_number) like 'TST%PH6%'",
    "repeat('X', 33)",
  ]) assert.ok(sql.includes(fixture), `missing fixture precheck: ${fixture}`);
});

test("registry SQL test covers role, ownership, audit, constraints and deletion assertions", () => {
  assert.match(sql, /does not simulate simultaneous writers/i);
  for (const assertion of [
    "Traffic Officer can view all records and create/update their own",
    "Traffic Officer cannot update records created by another officer",
    "Administrator can update records created by any registry user",
    "Finance Officer cannot read, create or update registry records",
    "inactive user cannot read, create or update registry records",
    "unauthenticated user cannot read the registry",
    "cannot supply offender audit metadata",
    "cannot update vehicle audit metadata",
    "unique_violation",
    "foreign_key_violation",
    "ON DELETE RESTRICT protects offenders linked to vehicles",
  ]) assert.ok(sql.includes(assertion), `missing SQL assertion: ${assertion}`);
});
