import type { PaymentMethod } from "@/types/database";

const paymentMethods: readonly PaymentMethod[] = ["bank_transfer", "pos", "cash", "other"];
const paymentIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const amountPattern = /^(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?$/;

export type PaymentInput = {
  ticketId: string;
  amount: string;
  method: PaymentMethod;
  transactionReference: string | null;
};

export type PaymentInputResult = { success: true; data: PaymentInput } | { success: false; error: string };

export function isPaymentId(value: unknown): value is string {
  return typeof value === "string" && paymentIdPattern.test(value);
}

export function parsePaymentMethod(value: unknown): PaymentMethod | null {
  return typeof value === "string" && paymentMethods.includes(value as PaymentMethod)
    ? value as PaymentMethod
    : null;
}

export function parsePaymentAmount(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const amount = value.trim();
  if (!amountPattern.test(amount)) return null;
  const [whole, fraction = ""] = amount.split(".");
  const normalized = `${whole}.${fraction.padEnd(2, "0")}`;
  if (normalized === "0.00") return null;
  return normalized;
}

export function validatePaymentInput(input: Record<string, unknown>): PaymentInputResult {
  if (typeof input.ticketId !== "string" || !paymentIdPattern.test(input.ticketId)) {
    return { success: false, error: "Choose an unpaid ticket from the search results." };
  }
  const amount = parsePaymentAmount(input.amount);
  if (amount === null) return { success: false, error: "Enter a positive NGN amount with no more than two decimal places." };
  const method = parsePaymentMethod(input.method);
  if (!method) return { success: false, error: "Choose a supported payment method." };

  let transactionReference: string | null = null;
  if (input.transactionReference !== undefined && input.transactionReference !== null) {
    if (typeof input.transactionReference !== "string") {
      return { success: false, error: "The transaction reference is invalid." };
    }
    transactionReference = input.transactionReference.trim() || null;
    if (transactionReference && (transactionReference.length > 120 || /[\u0000-\u001f\u007f]/u.test(transactionReference))) {
      return { success: false, error: "Transaction references must be 120 characters or fewer and contain no control characters." };
    }
  }

  return { success: true, data: { ticketId: input.ticketId, amount, method, transactionReference } };
}

export function paymentMethodLabel(method: PaymentMethod): string {
  return {
    bank_transfer: "Bank Transfer",
    pos: "POS",
    cash: "Cash",
    other: "Other",
  }[method];
}
