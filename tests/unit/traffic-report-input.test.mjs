import assert from "node:assert/strict";
import { test } from "node:test";

import { validateTrafficReportInput } from "../../src/modules/roads/schemas/traffic-report-input.ts";

const validReport = {
  roadId: "60000000-0000-4000-8000-000000000001",
  condition: "heavy",
  description: "Traffic is moving slowly.",
};

test("valid reports accept only an active-road identifier, condition and optional note", () => {
  assert.deepEqual(validateTrafficReportInput(validReport), {
    success: true,
    data: {
      roadId: validReport.roadId,
      condition: "heavy",
      description: "Traffic is moving slowly.",
    },
  });
});

test("unsupported conditions and malformed road references are rejected", () => {
  assert.equal(validateTrafficReportInput({ ...validReport, condition: "unknown" }).success, false);
  assert.equal(validateTrafficReportInput({ ...validReport, roadId: "not-a-uuid" }).success, false);
});

test("report notes are trimmed and length-limited", () => {
  assert.equal(validateTrafficReportInput({ ...validReport, description: "  " }).success, true);
  assert.equal(validateTrafficReportInput({ ...validReport, description: "x".repeat(1001) }).success, false);
});

test("client-supplied timestamps and officer identities are not accepted input fields", () => {
  const result = validateTrafficReportInput({
    ...validReport,
    submittedAt: "2000-01-01T00:00:00.000Z",
    reportingOfficerId: "60000000-0000-4000-8000-000000000099",
  });

  assert.deepEqual(result, {
    success: true,
    data: {
      roadId: validReport.roadId,
      condition: "heavy",
      description: "Traffic is moving slowly.",
    },
  });
});
