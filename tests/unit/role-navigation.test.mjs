import assert from "node:assert/strict";
import { test } from "node:test";

import { getRoleNavigation } from "../../src/modules/auth/utils/role-navigation.ts";

test("administrator navigation includes roads, vehicle/offender registries and existing management", () => {
  assert.deepEqual(getRoleNavigation("administrator"), [
    { href: "/dashboard", label: "Overview" },
    { href: "/roads", label: "Road management" },
    { href: "/vehicles", label: "Vehicle registry" },
    { href: "/offenders", label: "Offender registry" },
    { href: "/users", label: "User management" },
    { href: "/violations", label: "Violation management" },
    { href: "/settings/traffic", label: "Traffic settings" },
    { href: "/incidents", label: "Incidents" },
    { href: "/tickets", label: "Tickets" },
    { href: "/payments", label: "Payments" },
    { href: "/reports", label: "Reports" },
    { href: "/audit", label: "Audit history" },
  ]);
});

test("traffic officer navigation includes observations, vehicle/offender registries and incidents", () => {
  assert.deepEqual(getRoleNavigation("traffic_officer"), [
    { href: "/dashboard", label: "Overview" },
    { href: "/reports/new", label: "Submit traffic report" },
    { href: "/vehicles", label: "Vehicle registry" },
    { href: "/offenders", label: "Offender registry" },
    { href: "/incidents", label: "Incidents" },
    { href: "/tickets", label: "Tickets" },
    { href: "/reports", label: "Reports" },
  ]);
});

test("finance officer navigation includes tickets and payments without management registries", () => {
  assert.deepEqual(getRoleNavigation("finance_officer"), [
    { href: "/dashboard", label: "Overview" },
    { href: "/tickets", label: "Tickets" },
    { href: "/payments", label: "Payments" },
    { href: "/reports", label: "Reports" },
  ]);
});
