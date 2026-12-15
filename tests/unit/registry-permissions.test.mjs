import assert from "node:assert/strict";
import { test } from "node:test";

import { canUseVehicleOffenderRegistry } from "../../src/modules/auth/utils/registry-access.ts";

const administrator = { id: "admin-id", role: "administrator", is_active: true };
const officer = { id: "officer-id", role: "traffic_officer", is_active: true };
const finance = { id: "finance-id", role: "finance_officer", is_active: true };

test("active Administrators can read, create, and update every registry record", () => {
  for (const operation of ["read", "create", "update"]) {
    assert.equal(canUseVehicleOffenderRegistry(administrator, operation, "another-user"), true);
  }
});

test("active Traffic Officers can read and create, but update only records they created", () => {
  assert.equal(canUseVehicleOffenderRegistry(officer, "read"), true);
  assert.equal(canUseVehicleOffenderRegistry(officer, "create"), true);
  assert.equal(canUseVehicleOffenderRegistry(officer, "update", officer.id), true);
  assert.equal(canUseVehicleOffenderRegistry(officer, "update", "another-user"), false);
  assert.equal(canUseVehicleOffenderRegistry(officer, "update"), false);
});

test("Finance Officers, inactive profiles, and missing profiles are denied", () => {
  assert.equal(canUseVehicleOffenderRegistry(finance, "read"), false);
  assert.equal(canUseVehicleOffenderRegistry(finance, "create"), false);
  assert.equal(canUseVehicleOffenderRegistry({ ...officer, is_active: false }, "read"), false);
  assert.equal(canUseVehicleOffenderRegistry(null, "read"), false);
});
