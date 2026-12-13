import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getFreshnessTransitionDelayMs,
  getNextFreshnessTransition,
  getTrafficFreshnessPresentation,
  startFreshnessRefresh,
} from "../../src/modules/roads/utils/traffic-freshness.ts";
import { toTrafficReportDisplay } from "../../src/modules/roads/utils/traffic-report-display.ts";
import {
  getRoadHistoryPageCount,
  parseRoadHistoryPage,
} from "../../src/modules/roads/utils/road-history-pagination.ts";

test("all database freshness states have clear separate presentation labels", () => {
  const expected = {
    fresh: "Fresh",
    becoming_outdated: "Becoming outdated",
    expired: "Expired",
    unknown: "Unknown",
  };

  for (const [status, label] of Object.entries(expected)) {
    assert.equal(getTrafficFreshnessPresentation(status).label, label);
  }
});

test("report display preserves database freshness, including an expired historical report", () => {
  const display = toTrafficReportDisplay({
    id: "expired-report",
    condition: "heavy",
    submitted_at: "2026-12-13T10:00:00.000Z",
    evaluated_at: "2026-12-13T10:31:00.000Z",
    freshness_status: "expired",
    description: "Old queue report",
    is_demo: false,
  }, { name: "Ogui Road", road_code: "OG-01" });

  assert.equal(display.freshnessStatus, "expired");
  assert.equal(display.evaluatedAt, "2026-12-13T10:31:00.000Z");
  assert.equal(display.description, "Old queue report");
});

test("road history pagination can reach older expired reports without an unbounded query", () => {
  assert.equal(parseRoadHistoryPage("2"), 2);
  assert.equal(parseRoadHistoryPage("0"), 1);
  assert.equal(parseRoadHistoryPage("1.5"), 1);
  assert.equal(getRoadHistoryPageCount(0), 0);
  assert.equal(getRoadHistoryPageCount(20), 1);
  assert.equal(getRoadHistoryPageCount(21), 2);
});

test("refresh selection chooses the earliest database transition and handles exact boundaries", () => {
  const transition = getNextFreshnessTransition([
    { next_transition_at: "2026-12-13T10:30:00.000Z", evaluated_at: "2026-12-13T10:00:00.000Z" },
    { next_transition_at: "2026-12-13T10:12:00.000Z", evaluated_at: "2026-12-13T10:00:00.000Z" },
    { next_transition_at: null, evaluated_at: "2026-12-13T10:00:00.000Z" },
  ]);

  assert.deepEqual(transition, {
    transitionAt: "2026-12-13T10:12:00.000Z",
    evaluatedAt: "2026-12-13T10:00:00.000Z",
  });
  assert.equal(getFreshnessTransitionDelayMs(transition), 12 * 60_000);
  assert.equal(getFreshnessTransitionDelayMs({
    transitionAt: "2026-12-13T10:12:00.000Z",
    evaluatedAt: "2026-12-13T10:12:00.000Z",
  }), 0);
  assert.equal(getNextFreshnessTransition([
    { next_transition_at: null, evaluated_at: "2026-12-13T10:00:00.000Z" },
  ]), null);
});

test("dashboard refresh schedules once, refreshes on visibility, and cleans up timer/listener", () => {
  const timers = new Map();
  const listeners = new Set();
  let nextTimer = 0;
  let refreshed = 0;
  let cleared = 0;
  const runtime = {
    setTimeout(callback, delayMs) {
      const id = ++nextTimer;
      timers.set(id, { callback, delayMs });
      return id;
    },
    clearTimeout(id) {
      cleared += 1;
      timers.delete(id);
    },
    addVisibilityListener(listener) { listeners.add(listener); },
    removeVisibilityListener(listener) { listeners.delete(listener); },
    isVisible: () => true,
  };

  const cleanup = startFreshnessRefresh(
    () => { refreshed += 1; },
    { transitionAt: "2026-12-13T10:30:00.000Z", evaluatedAt: "2026-12-13T10:00:00.000Z" },
    runtime,
  );

  assert.equal(timers.get(1).delayMs, 30 * 60_000);
  for (const listener of listeners) listener();
  assert.equal(refreshed, 1);
  timers.get(1).callback();
  assert.equal(refreshed, 2);

  cleanup();
  assert.equal(cleared, 1);
  assert.equal(listeners.size, 0);
});

test("missing transitions schedule no timer but retain safe visibility refresh", () => {
  let scheduled = 0;
  let refreshed = 0;
  let listener;
  const runtime = {
    setTimeout() { scheduled += 1; return 1; },
    clearTimeout() {},
    addVisibilityListener(callback) { listener = callback; },
    removeVisibilityListener() { listener = undefined; },
    isVisible: () => true,
  };

  const cleanup = startFreshnessRefresh(() => { refreshed += 1; }, null, runtime);
  assert.equal(scheduled, 0);
  listener();
  assert.equal(refreshed, 1);
  cleanup();
  assert.equal(listener, undefined);
});
