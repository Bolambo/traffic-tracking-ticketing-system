import assert from "node:assert/strict";
import { test } from "node:test";

import {
  formatDashboardMetric,
  getDashboardMetricMessage,
} from "../../src/modules/dashboard/utils/metric-display.ts";

test("an available zero count is displayed as zero", () => {
  const result = { state: "available", data: 0 };

  assert.equal(formatDashboardMetric(result), "0");
  assert.equal(getDashboardMetricMessage(result), "Current records");
});

test("unavailable metrics are not represented as zero", () => {
  const result = { state: "unavailable", message: "Road records are not available yet." };

  assert.equal(formatDashboardMetric(result), "Unavailable");
  assert.equal(getDashboardMetricMessage(result), result.message);
});

test("query errors are visible as unavailable rather than a false count", () => {
  const result = { state: "error", message: "Dashboard data could not be loaded." };

  assert.equal(formatDashboardMetric(result), "Unavailable");
  assert.equal(getDashboardMetricMessage(result), result.message);
});
