import assert from "node:assert/strict";
import { test } from "node:test";

import { getRoleNavigation } from "../../src/modules/auth/utils/role-navigation.ts";

test("administrator navigation includes user management", () => {
  assert.deepEqual(getRoleNavigation("administrator"), [
    { href: "/dashboard", label: "Overview" },
    { href: "/users", label: "User management" },
  ]);
});

test("officer navigation does not include administrator user management", () => {
  for (const role of ["traffic_officer", "finance_officer"]) {
    assert.deepEqual(getRoleNavigation(role), [
      { href: "/dashboard", label: "Overview" },
    ]);
  }
});
