export type OffenderInput = {
  fullName: string;
  phone: string | null;
  address: string | null;
  driverLicenseNumber: string | null;
  notes: string | null;
};

export type OffenderValidationResult =
  | { success: true; data: OffenderInput }
  | { success: false; error: string };

type OffenderInputValue = {
  fullName?: unknown;
  phone?: unknown;
  address?: unknown;
  driverLicenseNumber?: unknown;
  notes?: unknown;
};

function trimPostgresWhitespace(value: string): string {
  return value.replace(/^[ \t\n\r\f\v]+|[ \t\n\r\f\v]+$/g, "");
}

function requiredName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = trimPostgresWhitespace(value);
  const characterCount = [...trimmed].length;
  return characterCount >= 1 && characterCount <= 120 ? trimmed : null;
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

export function validateOffenderInput(input: OffenderInputValue): OffenderValidationResult {
  const fullName = requiredName(input.fullName);
  if (!fullName) return { success: false, error: "Full name is required and must be 120 characters or fewer." };

  const phone = optionalText(input.phone, "Phone", 40);
  if (!phone.success) return phone;
  const address = optionalText(input.address, "Address", 1000);
  if (!address.success) return address;
  const driverLicenseNumber = optionalText(input.driverLicenseNumber, "Driver's licence number", 80);
  if (!driverLicenseNumber.success) return driverLicenseNumber;
  const notes = optionalText(input.notes, "Notes", 2000);
  if (!notes.success) return notes;

  return {
    success: true,
    data: {
      fullName,
      phone: phone.value,
      address: address.value,
      driverLicenseNumber: driverLicenseNumber.value,
      notes: notes.value,
    },
  };
}
