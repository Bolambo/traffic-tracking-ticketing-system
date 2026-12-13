import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  canAccessIncidents,
  canCreateIncidents,
  canResolveIncident,
  canViewIncident,
} from "../../src/modules/incidents/utils/incident-permissions.ts";

const administrator = { id: "admin-1", role: "administrator", is_active: true };
const officer = { id: "officer-1", role: "traffic_officer", is_active: true };
const anotherOfficer = { id: "officer-2", role: "traffic_officer", is_active: true };
const finance = { id: "finance-1", role: "finance_officer", is_active: true };
const inactiveOfficer = { id: "officer-inactive", role: "traffic_officer", is_active: false };
const activeIncident = { reporting_officer_id: officer.id, status: "active" };

test("only active Administrators and Traffic Officers can access or create incidents", () => {
  assert.equal(canAccessIncidents(administrator), true);
  assert.equal(canAccessIncidents(officer), true);
  assert.equal(canAccessIncidents(finance), false);
  assert.equal(canAccessIncidents(inactiveOfficer), false);
  assert.equal(canAccessIncidents(null), false);
  assert.equal(canCreateIncidents(administrator), true);
  assert.equal(canCreateIncidents(officer), true);
  assert.equal(canCreateIncidents(finance), false);
});

test("Administrators resolve any active incident and Traffic Officers only their own", () => {
  assert.equal(canResolveIncident(administrator, activeIncident), true);
  assert.equal(canResolveIncident(officer, activeIncident), true);
  assert.equal(canResolveIncident(anotherOfficer, activeIncident), false);
  assert.equal(canResolveIncident(finance, activeIncident), false);
  assert.equal(canResolveIncident(inactiveOfficer, activeIncident), false);
  assert.equal(canResolveIncident(officer, { ...activeIncident, status: "resolved" }), false);
});

test("incident detail access is limited to Administrators and the reporting Traffic Officer", () => {
  assert.equal(canViewIncident(administrator, activeIncident), true);
  assert.equal(canViewIncident(officer, activeIncident), true);
  assert.equal(canViewIncident(anotherOfficer, activeIncident), false);
  assert.equal(canViewIncident(finance, activeIncident), false);
  assert.equal(canViewIncident(inactiveOfficer, activeIncident), false);
});

test("incident pages and both server actions call the shared server-side access guard", () => {
  const protectedPages = [
    "../../src/app/(dashboard)/incidents/page.tsx",
    "../../src/app/(dashboard)/incidents/history/page.tsx",
    "../../src/app/(dashboard)/incidents/new/page.tsx",
    "../../src/app/(dashboard)/incidents/[incidentId]/page.tsx",
  ];

  for (const path of protectedPages) {
    assert.match(readFileSync(new URL(path, import.meta.url), "utf8"), /await requireIncidentAccess\(\)/, path);
  }

  const actions = readFileSync(new URL("../../src/modules/incidents/actions/incidents.ts", import.meta.url), "utf8");
  assert.equal((actions.match(/await requireIncidentAccess\(\)/g) ?? []).length, 2);
});
