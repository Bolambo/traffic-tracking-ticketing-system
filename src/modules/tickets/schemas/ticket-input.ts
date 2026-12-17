import type { TicketStatus } from "@/types/database";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const localDateTimePattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const validStatuses: readonly TicketStatus[] = ["unpaid", "paid", "cancelled"];

export type TicketIssueInput = {
  offenderId: string;
  vehicleId: string;
  violationTypeId: string;
  roadId: string;
  occurredAt: string;
  description: string;
};

export type TicketInputResult = { success: true; data: TicketIssueInput } | { success: false; error: string };

export function isTicketId(value: unknown): value is string {
  return typeof value === "string" && uuidPattern.test(value);
}

export function parseTicketStatus(value: unknown): TicketStatus | null {
  return typeof value === "string" && validStatuses.includes(value as TicketStatus)
    ? value as TicketStatus
    : null;
}

export function normalizeTicketSearch(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 120) : "";
}

export function parseLagosDateTime(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = localDateTimePattern.exec(value);
  if (!match) return null;

  const [, year, month, day, hour, minute] = match;
  const timestamp = Date.parse(`${value}:00+01:00`);
  if (!Number.isFinite(timestamp)) return null;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(timestamp));
  const actual = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  if (actual.year !== year || actual.month !== month || actual.day !== day
    || actual.hour !== hour || actual.minute !== minute) return null;

  return new Date(timestamp).toISOString();
}

export function validateTicketIssueInput(input: Record<string, unknown>): TicketInputResult {
  const offenderId = input.offenderId;
  const vehicleId = input.vehicleId;
  const violationTypeId = input.violationTypeId;
  const roadId = input.roadId;
  if (!isTicketId(offenderId) || !isTicketId(vehicleId) || !isTicketId(violationTypeId) || !isTicketId(roadId)) {
    return { success: false, error: "Select a vehicle, offender, active violation and road from the search results." };
  }

  const occurredAt = parseLagosDateTime(input.occurredAt);
  if (!occurredAt) return { success: false, error: "Enter a valid occurrence date and time in Nigeria time." };

  const description = typeof input.description === "string" ? input.description.trim() : "";
  if (!description || description.length > 2000) {
    return { success: false, error: "Enter a ticket description between 1 and 2,000 characters." };
  }

  return {
    success: true,
    data: { offenderId, vehicleId, violationTypeId, roadId, occurredAt, description },
  };
}
