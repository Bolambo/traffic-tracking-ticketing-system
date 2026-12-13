export type TrafficValidityValidation =
  | { success: true; minutes: number }
  | { success: false; error: string };

export function validateTrafficValidity(value: unknown): TrafficValidityValidation {
  const input = typeof value === "number"
    ? String(value)
    : typeof value === "string"
      ? value.trim()
      : "";

  if (!/^\d+$/.test(input)) {
    return { success: false, error: "Enter a whole number of minutes." };
  }

  const minutes = Number(input);
  if (!Number.isSafeInteger(minutes) || minutes < 1 || minutes > 1440) {
    return { success: false, error: "Validity must be between 1 and 1,440 minutes." };
  }

  return { success: true, minutes };
}
