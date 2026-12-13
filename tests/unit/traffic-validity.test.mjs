import assert from "node:assert/strict";
import { test } from "node:test";

import { validateTrafficValidity } from "../../src/modules/traffic-settings/schemas/traffic-validity.ts";

test("traffic validity accepts whole minutes at both configured limits", () => {
  assert.deepEqual(validateTrafficValidity("1"), { success: true, minutes: 1 });
  assert.deepEqual(validateTrafficValidity(1440), { success: true, minutes: 1440 });
});

test("traffic validity rejects blank, fractional, nonnumeric, and out-of-range values", () => {
  for (const value of ["", "  ", "1.5", "abc", "0", "1441", null, undefined]) {
    assert.equal(validateTrafficValidity(value).success, false, `accepted ${String(value)}`);
  }
});
