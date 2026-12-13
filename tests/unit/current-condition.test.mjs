import assert from "node:assert/strict";
import { test } from "node:test";

import { countRoadConditions } from "../../src/modules/roads/utils/current-condition.ts";

test("road condition counts are independent and include Unknown", () => {
  const counts = countRoadConditions([
    { current_condition: "free_flowing" },
    { current_condition: "moderate" },
    { current_condition: "heavy" },
    { current_condition: "blocked" },
    { current_condition: "unknown" },
    { current_condition: "unknown" },
  ]);

  assert.deepEqual(counts, {
    free_flowing: 1,
    moderate: 1,
    heavy: 1,
    blocked: 1,
    unknown: 2,
  });
});

test("an empty road set produces verified zero counts", () => {
  assert.deepEqual(countRoadConditions([]), {
    free_flowing: 0,
    moderate: 0,
    heavy: 0,
    blocked: 0,
    unknown: 0,
  });
});
