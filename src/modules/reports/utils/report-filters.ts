const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const conditions = ["free_flowing", "moderate", "heavy", "blocked"] as const;
const ticketStatuses = ["unpaid", "paid", "cancelled"] as const;
const incidentStatuses = ["active", "resolved"] as const;
const incidentTypes = ["accident", "vehicle_breakdown", "road_obstruction", "road_closure", "other_traffic_disruption"] as const;
const paymentMethods = ["bank_transfer", "pos", "cash", "other"] as const;

export type ReportDateRange = { start: string | null; end: string | null; error: string | null };

function lagosStart(date: string): string | null {
  if (!datePattern.test(date)) return null;
  const milliseconds = Date.parse(`${date}T00:00:00+01:00`);
  if (!Number.isFinite(milliseconds)) return null;
  const actual = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(milliseconds));
  return actual === date ? new Date(milliseconds).toISOString() : null;
}

export function parseReportDateRange(from: unknown, through: unknown): ReportDateRange {
  const startDate = typeof from === "string" && from ? from : null;
  const endDate = typeof through === "string" && through ? through : null;
  if (!startDate && !endDate) return { start: null, end: null, error: null };
  const start = startDate ? lagosStart(startDate) : null;
  const endStart = endDate ? lagosStart(endDate) : null;
  if ((startDate && !start) || (endDate && !endStart)) return { start: null, end: null, error: "Enter valid dates for the reporting period." };
  const end = endStart ? new Date(Date.parse(endStart) + 24 * 60 * 60 * 1000).toISOString() : null;
  if (start && end && Date.parse(start) >= Date.parse(end)) return { start: null, end: null, error: "The reporting period is invalid." };
  if (start && end && Date.parse(end) - Date.parse(start) > 367 * 24 * 60 * 60 * 1000) return { start: null, end: null, error: "Choose a period of no more than one year." };
  return { start, end, error: null };
}

export function parseOptionalUuid(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  return typeof value === "string" && uuidPattern.test(value) ? value : undefined;
}

export function parseEnum<T extends string>(value: unknown, allowed: readonly T[]): T | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  return typeof value === "string" && allowed.includes(value as T) ? value as T : undefined;
}

export const parseTrafficCondition = (value: unknown) => parseEnum(value, conditions);
export const parseTicketStatus = (value: unknown) => parseEnum(value, ticketStatuses);
export const parseIncidentStatus = (value: unknown) => parseEnum(value, incidentStatuses);
export const parseIncidentType = (value: unknown) => parseEnum(value, incidentTypes);
export const parsePaymentMethod = (value: unknown) => parseEnum(value, paymentMethods);

export function normalizeReportSearch(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().slice(0, 120);
  return normalized || null;
}

export function normalizeReportPage(value: unknown): number {
  if (typeof value !== "string" && typeof value !== "number") return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1;
}

export function toLagosDateBoundary(range: ReportDateRange): { start: string | null; end: string | null } {
  return { start: range.start, end: range.end };
}
