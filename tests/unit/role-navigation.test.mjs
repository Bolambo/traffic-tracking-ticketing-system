import assert from "node:assert/strict";
import { test } from "node:test";

import { getRoleNavigation } from "../../src/modules/auth/utils/role-navigation.ts";

test("administrator navigation includes user management", () => {
  assert.deepEqual(getRoleNavigation("administrator"), [
    { href: "/dashboard", label: "Overview" },
    { href: "/roads", label: "Road management" },
    { href: "/users", label: "User management" },
  ]);
});

test("traffic officer navigation includes observation submission only", () => {
  assert.deepEqual(getRoleNavigation("traffic_officer"), [
    { href: "/dashboard", label: "Overview" },
    { href: "/reports/new", label: "Submit traffic report" },
  ]);
});

test("finance officer navigation remains limited to dashboard access", () => {
  assert.deepEqual(getRoleNavigation("finance_officer"), [
    { href: "/dashboard", label: "Overview" },
  ]);
});
