export type VehicleInput = {
  registrationNumber: string;
  vehicleType: string;
  make: string | null;
  model: string | null;
  colour: string | null;
  offenderId: string | null;
  notes: string | null;
};

export type VehicleValidationResult =
  | { success: true; data: VehicleInput }
  | { success: false; error: string };

type VehicleInputValue = {
  registrationNumber?: unknown;
  vehicleType?: unknown;
  make?: unknown;
  model?: unknown;
  colour?: unknown;
  offenderId?: unknown;
  notes?: unknown;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeVehicleRegistrationNumber(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[ \t\n\r\f\v]+/g, "").toUpperCase();
}

function trimPostgresWhitespace(value: string): string {
  return value.replace(/^[ \t\n\r\f\v]+|[ \t\n\r\f\v]+$/g, "");
}

function requiredText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = trimPostgresWhitespace(value);
  const characterCount = [...trimmed].length;
  if (characterCount < 1 || characterCount > maxLength) return null;
  return trimmed;
}

function optionalText(
  value: unknown,
  label: string,
  maxLength: number,
): { success: true; value: string | null } | { success: false; error: string } {
  if (value === undefined || value === null) return { success: true, value: null };
  if (typeof value !== "string") return { success: false, error: `${label} must be text.` };
  const trimmed = trimPostgresWhitespace(value);
  if (!trimmed) return { success: true, value: null };
  if ([...trimmed].length > maxLength) {
    return { success: false, error: `${label} must be ${maxLength} characters or fewer.` };
  }
  return { success: true, value: trimmed };
}

export function validateVehicleInput(input: VehicleInputValue): VehicleValidationResult {
  const registrationNumber = normalizeVehicleRegistrationNumber(input.registrationNumber);
  if (/\p{Cc}/u.test(registrationNumber)
    || [...registrationNumber].length < 1
    || [...registrationNumber].length > 32) {
    return { success: false, error: "Registration number must contain 1 to 32 non-whitespace characters." };
  }

  const vehicleType = requiredText(input.vehicleType, 80);
  if (!vehicleType) return { success: false, error: "Vehicle type is required and must be 80 characters or fewer." };

  const make = optionalText(input.make, "Make", 80);
  if (!make.success) return make;
  const model = optionalText(input.model, "Model", 80);
  if (!model.success) return model;
  const colour = optionalText(input.colour, "Colour", 60);
  if (!colour.success) return colour;
  const notes = optionalText(input.notes, "Notes", 2000);
  if (!notes.success) return notes;

  let offenderId: string | null = null;
  if (input.offenderId !== undefined && input.offenderId !== null) {
    if (typeof input.offenderId !== "string") {
      return { success: false, error: "Select a valid associated offender or leave the field blank." };
    }
    const selectedOffenderId = trimPostgresWhitespace(input.offenderId);
    if (selectedOffenderId) {
      if (!uuidPattern.test(selectedOffenderId)) {
        return { success: false, error: "Select a valid associated offender or leave the field blank." };
      }
      offenderId = selectedOffenderId;
    }
  }

  return {
    success: true,
    data: {
      registrationNumber,
      vehicleType,
      make: make.value,
      model: model.value,
      colour: colour.value,
      offenderId,
      notes: notes.value,
    },
  };
}
