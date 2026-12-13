import assert from "node:assert/strict";
import { test } from "node:test";

import { validateRoadInput } from "../../src/modules/roads/schemas/road-input.ts";

const validRoad = {
  roadCode: "  tst-road-01  ",
  name: "Synthetic Test Road",
  area: "Unit-test fixture",
  description: "",
  roadType: "Arterial",
  latitude: "6.441234",
  longitude: "7.498765",
};

test("valid road details are normalized and coordinates parsed", () => {
  assert.deepEqual(validateRoadInput(validRoad), {
    success: true,
    data: {
      roadCode: "TST-ROAD-01",
      name: "Synthetic Test Road",
      area: "Unit-test fixture",
      description: "",
      roadType: "Arterial",
      latitude: 6.441234,
      longitude: 7.498765,
    },
  });
});

test("invalid coordinate ranges are rejected", () => {
  assert.match(
    validateRoadInput({ ...validRoad, latitude: "90.000001" }).error,
    /Latitude must be between/,
  );
  assert.match(
    validateRoadInput({ ...validRoad, longitude: "-180.000001" }).error,
    /Longitude must be between/,
  );
});

test("coordinates with more than six decimals are rejected instead of rounded", () => {
  const result = validateRoadInput({ ...validRoad, latitude: "6.4412345" });
  assert.equal(result.success, false);
  assert.match(result.error, /at most six decimal places/);
});

test("road identifiers and required details are validated", () => {
  assert.equal(validateRoadInput({ ...validRoad, roadCode: "x" }).success, false);
  assert.equal(validateRoadInput({ ...validRoad, name: " " }).success, false);
  assert.equal(validateRoadInput({ ...validRoad, area: "" }).success, false);
});
