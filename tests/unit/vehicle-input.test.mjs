import assert from "node:assert/strict";
import { test } from "node:test";

import {
  normalizeVehicleRegistrationNumber,
  validateVehicleInput,
} from "../../src/modules/vehicles/schemas/vehicle-input.ts";

const validVehicle = {
  registrationNumber: " ab 12-cd ",
  vehicleType: " Saloon car ",
  make: " Toyota ",
  model: " Corolla ",
  colour: " Silver ",
  offenderId: "70000000-0000-4000-8000-000000000001",
  notes: " Fleet vehicle ",
};

test("vehicle input normalizes registration and trims supplied details", () => {
  assert.deepEqual(validateVehicleInput(validVehicle), {
    success: true,
    data: {
      registrationNumber: "AB12-CD",
      vehicleType: "Saloon car",
      make: "Toyota",
      model: "Corolla",
      colour: "Silver",
      offenderId: validVehicle.offenderId,
      notes: "Fleet vehicle",
    },
  });
});

test("optional vehicle fields may be omitted or blank", () => {
  const result = validateVehicleInput({ registrationNumber: "XY/ 7", vehicleType: "Van" });
  assert.deepEqual(result, {
    success: true,
    data: {
      registrationNumber: "XY/7",
      vehicleType: "Van",
      make: null,
      model: null,
      colour: null,
      offenderId: null,
      notes: null,
    },
  });
  assert.equal(validateVehicleInput({ ...validVehicle, offenderId: "   " }).success, true);
});

test("vehicle text values containing only database whitespace normalize to null or fail if required", () => {
  const whitespace = " \t\r\n\f\v ";
  assert.deepEqual(validateVehicleInput({
    registrationNumber: "AB/12-XY",
    vehicleType: "Car",
    make: whitespace,
    model: whitespace,
    colour: whitespace,
    notes: whitespace,
  }), {
    success: true,
    data: {
      registrationNumber: "AB/12-XY",
      vehicleType: "Car",
      make: null,
      model: null,
      colour: null,
      offenderId: null,
      notes: null,
    },
  });
  assert.equal(validateVehicleInput({ registrationNumber: "AB/12-XY", vehicleType: whitespace }).success, false);
});

test("vehicle input rejects empty or overlong required data and malformed offender links", () => {
  assert.equal(validateVehicleInput({ ...validVehicle, registrationNumber: " \t\r\n\f\v " }).success, false);
  assert.equal(validateVehicleInput({ ...validVehicle, registrationNumber: "X".repeat(33) }).success, false);
  assert.equal(validateVehicleInput({ ...validVehicle, registrationNumber: "AB\u0001CD" }).success, false);
  assert.equal(validateVehicleInput({ ...validVehicle, vehicleType: " \t\r\n\f\v " }).success, false);
  assert.equal(validateVehicleInput({ ...validVehicle, offenderId: "not-a-uuid" }).success, false);
});

test("vehicle validation does not return browser-supplied audit fields", () => {
  const result = validateVehicleInput({ ...validVehicle, createdBy: "forged-user", createdAt: "2000-01-01" });
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal("createdBy" in result.data, false);
    assert.equal("createdAt" in result.data, false);
  }
});

test("registration normalization uppercases, removes whitespace, and preserves punctuation", () => {
  assert.equal(normalizeVehicleRegistrationNumber("  en / 07-xy\t\r\n\f\v"), "EN/07-XY");
  assert.equal(normalizeVehicleRegistrationNumber(null), "");
});
