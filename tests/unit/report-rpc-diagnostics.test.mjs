import assert from "node:assert/strict";
import { test } from "node:test";
import { withReportRpcDiagnostics } from "../../src/modules/reports/utils/report-rpc-diagnostics.ts";

test("returned report RPC errors warn with sanitized fields and preserve the response", async () => {
  const originalConsoleWarn = console.warn;
  const originalConsoleError = console.error;
  const logs = [];
  const errors = [];
  console.warn = (...values) => logs.push(values);
  console.error = (...values) => errors.push(values);

  try {
    const response = {
      data: null,
      error: {
        code: "PGRST202",
        message: 'RPC failed for "John Doe" at john.doe@example.test',
        details: "phone=+234 803 123 4567; Key (full_name)=(John Doe); Failing row contains (person@example.test, John Doe)",
        hint: "Bearer eyJheader.payload.signature",
      },
    };

    const result = await withReportRpcDiagnostics("payments", "search_payment_report", async () => response);

    assert.strictEqual(result, response);
    assert.equal(logs.length, 1);
    assert.equal(errors.length, 0);
    assert.equal(logs[0][0], "[phase9-report-rpc]");
    assert.deepEqual(logs[0][1], {
      report: "payments",
      rpc: "search_payment_report",
      failureType: "returned_rpc_error",
      code: "PGRST202",
      message: "RPC failed for [redacted-value] at [redacted-email]",
      details: "[redacted-field]=[redacted] [redacted-number]; [redacted-row-value]; [redacted-row]",
      hint: "Bearer [redacted]",
    });
    assert.doesNotMatch(JSON.stringify(logs), /John Doe|john\.doe@example\.test|803 123 4567|eyJheader/);
    assert.deepEqual(Object.keys(logs[0][1]).sort(), ["code", "details", "failureType", "hint", "message", "report", "rpc"]);
  } finally {
    console.warn = originalConsoleWarn;
    console.error = originalConsoleError;
  }
});

test("thrown network errors are classified, sanitized and rethrown unchanged", async () => {
  const originalConsoleWarn = console.warn;
  const originalConsoleError = console.error;
  const logs = [];
  const errors = [];
  const networkError = new TypeError("fetch failed for https://user:secret@example.test/path?token=private");
  console.warn = (...values) => logs.push(values);
  console.error = (...values) => errors.push(values);

  try {
    await assert.rejects(
      withReportRpcDiagnostics("tickets", "get_ticket_report_summary", async () => { throw networkError; }),
      (error) => error === networkError,
    );

    assert.equal(logs.length, 1);
    assert.equal(errors.length, 0);
    assert.deepEqual(logs[0][1], {
      report: "tickets",
      rpc: "get_ticket_report_summary",
      failureType: "thrown_network_exception",
      code: null,
      message: "fetch failed for [redacted-url]",
      details: null,
      hint: null,
    });
    assert.doesNotMatch(JSON.stringify(logs), /secret|private|user:/);
  } finally {
    console.warn = originalConsoleWarn;
    console.error = originalConsoleError;
  }
});
