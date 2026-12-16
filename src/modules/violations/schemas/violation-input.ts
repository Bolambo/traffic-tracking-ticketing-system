export type ViolationInput = {
  name: string;
  description: string | null;
  fineAmount: number;
};

export type ViolationValidationResult =
  | { success: true; data: ViolationInput }
  | { success: false; error: string };

type ViolationInputValue = {
  name?: unknown;
  description?: unknown;
  fineAmount?: unknown;
};

const postgresWhitespace = /^[ \t\n\r\f\v]+|[ \t\n\r\f\v]+$/g;

function trimmedText(value: string): string {
  return value.replace(postgresWhitespace, "");
}

function characterCount(value: string): number {
  return [...value].length;
}

function parseFineAmount(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const input = trimmedText(value);
  if (!/^\d+(?:\.\d{1,2})?$/.test(input)) return null;

  const integerPart = (input.split(".", 1)[0] ?? "").replace(/^0+(?=\d)/, "");
  if (integerPart.length > 10) return null;

  const amount = Number(input);
  if (!Number.isFinite(amount) || amount > 9_999_999_999.99) return null;
  return amount;
}

export function validateViolationInput(input: ViolationInputValue): ViolationValidationResult {
  if (typeof input.name !== "string") {
    return { success: false, error: "Enter a violation name." };
  }

  const name = trimmedText(input.name);
  if (characterCount(name) < 1 || characterCount(name) > 120 || /[\u0000-\u001f\u007f]/.test(name)) {
    return { success: false, error: "Violation name is required, must be 120 characters or fewer, and cannot contain control characters." };
  }

  let description: string | null = null;
  if (input.description !== undefined && input.description !== null) {
    if (typeof input.description !== "string") {
      return { success: false, error: "Description must be text." };
    }
    const normalizedDescription = trimmedText(input.description);
    if (normalizedDescription.includes("\u0000")) {
      return { success: false, error: "Description contains an unsupported character." };
    }
    if (characterCount(normalizedDescription) > 2000) {
      return { success: false, error: "Description must be 2,000 characters or fewer." };
    }
    description = normalizedDescription || null;
  }

  const fineAmount = parseFineAmount(input.fineAmount);
  if (fineAmount === null) {
    return { success: false, error: "Enter a non-negative fine amount with no more than two decimal places." };
  }

  return { success: true, data: { name, description, fineAmount } };
}

export function isViolationId(value: unknown): value is string {
  return typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
