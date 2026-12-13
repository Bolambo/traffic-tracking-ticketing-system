import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { TrafficReportNote } from "../../src/modules/roads/components/traffic-report-note.ts";
import { toTrafficReportDisplay } from "../../src/modules/roads/utils/traffic-report-display.ts";

const road = { name: "Ogui Road", road_code: "OG-01" };

test("traffic report display keeps its road, condition, timestamp, and note together", () => {
  const result = toTrafficReportDisplay({
    id: "report-1",
    condition: "heavy",
    submitted_at: "2026-12-13T10:15:00.000Z",
    evaluated_at: "2026-12-13T10:18:00.000Z",
    freshness_status: "becoming_outdated",
    description: "Queue building near the junction",
    is_demo: false,
  }, road);

  assert.deepEqual(result, {
    id: "report-1",
    roadName: "Ogui Road",
    roadCode: "OG-01",
    condition: "heavy",
    submittedAt: "2026-12-13T10:15:00.000Z",
    evaluatedAt: "2026-12-13T10:18:00.000Z",
    freshnessStatus: "becoming_outdated",
    description: "Queue building near the junction",
    isDemo: false,
  });

  const markup = renderToStaticMarkup(createElement(TrafficReportNote, { description: result.description }));
  assert.match(markup, /aria-label="Traffic observation note"/);
  assert.match(markup, /Observation note:/);
  assert.match(markup, /Queue building near the junction/);
});

test("missing or whitespace-only descriptions render no note section", () => {
  const report = {
    id: "report-2",
    condition: "free_flowing",
    submitted_at: "2026-12-13T10:20:00.000Z",
    evaluated_at: "2026-12-13T10:20:00.000Z",
    freshness_status: "fresh",
    is_demo: false,
  };

  const missing = toTrafficReportDisplay({ ...report, description: null }, road);
  const blank = toTrafficReportDisplay({ ...report, description: "   \n " }, road);

  assert.equal(missing.description, null);
  assert.equal(blank.description, null);
  assert.equal(renderToStaticMarkup(createElement(TrafficReportNote, { description: missing.description })), "");
  assert.equal(renderToStaticMarkup(createElement(TrafficReportNote, { description: blank.description })), "");
});
