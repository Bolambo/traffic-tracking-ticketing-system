import assert from "node:assert/strict";
import { test } from "node:test";

import { hasActiveProfile, hasActiveRole } from "../../src/modules/auth/utils/profile-access.ts";

test("active profiles can access only the required matching role", () => {
  const roles = ["administrator", "traffic_officer", "finance_officer"];

  for (const role of roles) {
    const profile = { role, is_active: true };

    assert.equal(hasActiveProfile(profile), true);
    assert.equal(hasActiveRole(profile, role), true);

    for (const otherRole of roles.filter((candidate) => candidate !== role)) {
      assert.equal(hasActiveRole(profile, otherRole), false);
    }
  }
});

test("inactive or missing profiles never pass active-role authorization", () => {
  for (const role of ["administrator", "traffic_officer", "finance_officer"]) {
    assert.equal(hasActiveProfile({ role, is_active: false }), false);
    assert.equal(hasActiveRole({ role, is_active: false }, role), false);
    assert.equal(hasActiveRole(null, role), false);
  }
});

test("traffic settings role guard allows only an active Administrator", () => {
  assert.equal(hasActiveRole({ role: "administrator", is_active: true }, "administrator"), true);
  assert.equal(hasActiveRole({ role: "traffic_officer", is_active: true }, "administrator"), false);
  assert.equal(hasActiveRole({ role: "finance_officer", is_active: true }, "administrator"), false);
  assert.equal(hasActiveRole({ role: "administrator", is_active: false }, "administrator"), false);
  assert.equal(hasActiveRole(null, "administrator"), false);
});
