import assert from "node:assert/strict";
import { test } from "node:test";

import { formatObservationAge } from "../../src/modules/roads/utils/road-display.ts";

const now = new Date("2026-12-12T12:00:00.000Z");

test("observation age uses relative time without classifying freshness", () => {
  assert.equal(formatObservationAge("2026-12-12T11:55:00.000Z", now), "5 minutes ago");
  assert.equal(formatObservationAge("2026-12-12T10:00:00.000Z", now), "2 hours ago");
  assert.equal(formatObservationAge("2026-12-09T12:00:00.000Z", now), "3 days ago");
});

test("missing or invalid observation times remain explicit", () => {
  assert.equal(formatObservationAge(null, now), "No observations");
  assert.equal(formatObservationAge("invalid", now), "Observation time unavailable");
});
