import assert from "node:assert/strict";
import { test } from "node:test";

import { validateOffenderInput } from "../../src/modules/offenders/schemas/offender-input.ts";

test("offender input requires a full name and normalizes optional contact fields", () => {
  assert.deepEqual(validateOffenderInput({
    fullName: "  Alex Example  ",
    phone: "  ",
    address: "  Independence Layout  ",
    driverLicenseNumber: " DL-123 ",
    notes: "  Record note  ",
  }), {
    success: true,
    data: {
      fullName: "Alex Example",
      phone: null,
      address: "Independence Layout",
      driverLicenseNumber: "DL-123",
      notes: "Record note",
    },
  });
});

test("phone, address, licence number and notes are optional", () => {
  assert.deepEqual(validateOffenderInput({ fullName: "Alex Example" }), {
    success: true,
    data: {
      fullName: "Alex Example",
      phone: null,
      address: null,
      driverLicenseNumber: null,
      notes: null,
    },
  });
});

test("offender input rejects a missing name, non-text values and fields beyond their limits", () => {
  assert.equal(validateOffenderInput({ fullName: " \t\r\n\f\v " }).success, false);
  assert.equal(validateOffenderInput({ fullName: 42 }).success, false);
  assert.equal(validateOffenderInput({ fullName: "Alex Example", phone: 123 }).success, false);
  assert.equal(validateOffenderInput({ fullName: "x".repeat(121) }).success, false);
  assert.equal(validateOffenderInput({ fullName: "Alex Example", address: "x".repeat(1001) }).success, false);
});

test("offender optional text with only database whitespace normalizes to null", () => {
  const whitespace = " \t\r\n\f\v ";
  assert.deepEqual(validateOffenderInput({
    fullName: "Alex Example",
    phone: whitespace,
    address: whitespace,
    driverLicenseNumber: whitespace,
    notes: whitespace,
  }), {
    success: true,
    data: {
      fullName: "Alex Example",
      phone: null,
      address: null,
      driverLicenseNumber: null,
      notes: null,
    },
  });
});

test("offender validation does not return browser-supplied audit metadata", () => {
  const result = validateOffenderInput({
    fullName: "Alex Example",
    createdBy: "forged-user",
    updatedBy: "forged-user",
    createdAt: "2000-01-01T00:00:00Z",
    updatedAt: "2000-01-01T00:00:00Z",
  });
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal("createdBy" in result.data, false);
    assert.equal("updatedBy" in result.data, false);
    assert.equal("createdAt" in result.data, false);
    assert.equal("updatedAt" in result.data, false);
  }
});

test("offender text limits count Unicode code points like PostgreSQL length", () => {
  assert.equal(validateOffenderInput({ fullName: "🚦".repeat(120) }).success, true);
  assert.equal(validateOffenderInput({ fullName: "🚦".repeat(121) }).success, false);
});
