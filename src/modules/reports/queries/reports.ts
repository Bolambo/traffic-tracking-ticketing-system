import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ReportFilterOption, TrafficIncidentRow } from "@/types/database";
import { normalizeReportPage, normalizeReportSearch, parseIncidentStatus, parseIncidentType, parseOptionalUuid, parsePaymentMethod, parseReportDateRange, parseTicketStatus, parseTrafficCondition } from "../utils/report-filters";
import { withReportRpcDiagnostics } from "../utils/report-rpc-diagnostics";

export type ReportResult<T> = { state: "available"; data: T } | { state: "error"; message: string };
type ReportRow = Record<string, unknown>;
type ReportFilters = { from?: unknown; through?: unknown; page?: unknown };
const pageSize = 25;

export async function getReportFilterOptions(kind: "traffic" | "incidents" | "tickets" | "payments" | "audit"): Promise<ReportFilterOption[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const result = kind === "tickets" || kind === "payments"
      ? await withReportRpcDiagnostics(kind, "get_report_filter_options", () =>
          supabase.rpc("get_report_filter_options", { p_kind: kind }))
      : await supabase.rpc("get_report_filter_options", { p_kind: kind });
    const { data, error } = result;
    return error || !data ? [] : data;
  } catch { return []; }
}

function invalid(message: string): ReportResult<never> { return { state: "error", message }; }
function available<T>(data: T): ReportResult<T> { return { state: "available", data }; }

function dateParams(input: ReportFilters) {
  const range = parseReportDateRange(input.from, input.through);
  return range.error ? { error: range.error } : { start: range.start, end: range.end };
}

export type TrafficReportFilters = ReportFilters & { roadId?: unknown; officerId?: unknown; condition?: unknown };
export async function getTrafficReport(input: TrafficReportFilters) {
  const dates = dateParams(input);
  const roadId = parseOptionalUuid(input.roadId);
  const officerId = parseOptionalUuid(input.officerId);
  const condition = parseTrafficCondition(input.condition);
  if (dates.error) return invalid(dates.error);
  if (roadId === undefined || officerId === undefined || condition === undefined) return invalid("Choose valid road, officer and traffic condition filters.");
  try {
    const supabase = await createSupabaseServerClient();
    const requestedPage = normalizeReportPage(input.page);
    const args = { p_start: dates.start ?? null, p_end: dates.end ?? null, p_road_id: roadId, p_officer_id: officerId, p_condition: condition,
      p_page: 1, p_page_size: pageSize };
    const [summary, rows, congested, currentRoads] = await Promise.all([
      supabase.rpc("get_traffic_observation_report_summary", { p_start: args.p_start, p_end: args.p_end, p_road_id: roadId, p_officer_id: officerId, p_condition: condition }),
      supabase.rpc("search_traffic_observation_report", args),
      supabase.rpc("get_congested_road_report", { p_start: dates.start ?? null, p_end: dates.end ?? null, p_road_id: roadId, p_officer_id: officerId, p_condition: condition }),
      supabase.from("road_condition_status").select("id,road_code,name,area,current_condition,freshness_status,latest_report_at,current_is_demo").eq("is_active", true).order("name"),
    ]);
    if (summary.error || !summary.data || rows.error || !rows.data || congested.error || !congested.data || currentRoads.error || !currentRoads.data) return invalid("Traffic reports could not be loaded. Confirm the Phase 9 migration is applied.");
    const totalCount = Number(rows.data[0]?.total_count ?? 0);
    const page = Math.min(requestedPage, Math.max(1, Math.ceil(totalCount / pageSize)));
    const result = page === 1 ? rows : await supabase.rpc("search_traffic_observation_report", { ...args, p_page: page });
    if (result.error || !result.data) return invalid("Traffic reports could not be loaded.");
    return available({ summary: summary.data[0], congestedRoads: congested.data, currentRoads: currentRoads.data, rows: result.data as ReportRow[], page, pageCount: Math.ceil(totalCount / pageSize), totalCount,
      filters: { from: typeof input.from === "string" ? input.from : "", through: typeof input.through === "string" ? input.through : "", roadId: roadId ?? "", officerId: officerId ?? "", condition: condition ?? "" } });
  } catch { return invalid("Traffic reports could not be loaded. Confirm the Phase 9 migration is applied."); }
}

export type TicketReportFilters = ReportFilters & { officerId?: unknown; violationId?: unknown; status?: unknown; search?: unknown };
export async function getTicketReport(input: TicketReportFilters) {
  const dates = dateParams(input);
  const officerId = parseOptionalUuid(input.officerId);
  const violationId = parseOptionalUuid(input.violationId);
  const status = parseTicketStatus(input.status);
  if (dates.error) return invalid(dates.error);
  if (officerId === undefined || violationId === undefined || status === undefined) return invalid("One or more ticket filters are invalid.");
  try {
    const supabase = await createSupabaseServerClient();
    const requestedPage = normalizeReportPage(input.page);
    const args = { p_start: dates.start ?? null, p_end: dates.end ?? null, p_officer_id: officerId, p_violation_id: violationId,
      p_status: status, p_search: normalizeReportSearch(input.search), p_page: 1, p_page_size: pageSize };
    const [summary, rows, breakdown] = await Promise.all([
      withReportRpcDiagnostics("tickets", "get_ticket_report_summary", () =>
        supabase.rpc("get_ticket_report_summary", { p_start: args.p_start, p_end: args.p_end, p_officer_id: officerId, p_violation_id: violationId, p_status: status })),
      withReportRpcDiagnostics("tickets", "search_ticket_report", () => supabase.rpc("search_ticket_report", args)),
      withReportRpcDiagnostics("tickets", "get_ticket_report_breakdown", () =>
        supabase.rpc("get_ticket_report_breakdown", { p_start: args.p_start, p_end: args.p_end, p_officer_id: officerId, p_violation_id: violationId, p_status: status })),
    ]);
    if (summary.error || !summary.data || rows.error || !rows.data || breakdown.error || !breakdown.data) return invalid("Ticket reports could not be loaded. Confirm the Phase 9 migration is applied.");
    const totalCount = Number(rows.data[0]?.total_count ?? 0);
    const page = Math.min(requestedPage, Math.max(1, Math.ceil(totalCount / pageSize)));
    const result = page === 1 ? rows : await withReportRpcDiagnostics("tickets", "search_ticket_report", () =>
      supabase.rpc("search_ticket_report", { ...args, p_page: page }));
    if (result.error || !result.data) return invalid("Ticket reports could not be loaded.");
    return available({ summary: summary.data[0], breakdown: breakdown.data, rows: result.data as ReportRow[], page, pageCount: Math.ceil(totalCount / pageSize), totalCount,
      filters: { from: typeof input.from === "string" ? input.from : "", through: typeof input.through === "string" ? input.through : "", officerId: officerId ?? "", violationId: violationId ?? "", status: status ?? "", search: normalizeReportSearch(input.search) ?? "" } });
  } catch { return invalid("Ticket reports could not be loaded. Confirm the Phase 9 migration is applied."); }
}

export type PaymentReportFilters = ReportFilters & { officerId?: unknown; issuerId?: unknown; violationId?: unknown; status?: unknown; method?: unknown };
export async function getPaymentReport(input: PaymentReportFilters) {
  const dates = dateParams(input);
  const officerId = parseOptionalUuid(input.officerId);
  const issuerId = parseOptionalUuid(input.issuerId);
  const violationId = parseOptionalUuid(input.violationId);
  const status = parseTicketStatus(input.status);
  const method = parsePaymentMethod(input.method);
  if (dates.error) return invalid(dates.error);
  if (officerId === undefined || issuerId === undefined || violationId === undefined || status === undefined || method === undefined) return invalid("One or more payment filters are invalid.");
  try {
    const supabase = await createSupabaseServerClient();
    const requestedPage = normalizeReportPage(input.page);
    const args = { p_start: dates.start ?? null, p_end: dates.end ?? null, p_officer_id: officerId, p_violation_id: violationId,
      p_status: status, p_method: method, p_page: 1, p_page_size: pageSize };
    const [summary, rows, breakdown] = await Promise.all([
      withReportRpcDiagnostics("payments", "get_payment_report_summary", () =>
        supabase.rpc("get_payment_report_summary", { p_start: args.p_start, p_end: args.p_end, p_officer_id: officerId, p_issuer_id: issuerId, p_violation_id: violationId, p_status: status, p_method: method })),
      withReportRpcDiagnostics("payments", "search_payment_report", () => supabase.rpc("search_payment_report", args)),
      withReportRpcDiagnostics("payments", "get_payment_report_breakdown", () =>
        supabase.rpc("get_payment_report_breakdown", { p_start: args.p_start, p_end: args.p_end, p_officer_id: officerId, p_violation_id: violationId, p_status: status, p_method: method })),
    ]);
    if (summary.error || !summary.data || rows.error || !rows.data || breakdown.error || !breakdown.data) return invalid("Payment reports could not be loaded. Confirm the Phase 9 migration is applied.");
    const totalCount = Number(rows.data[0]?.total_count ?? 0);
    const page = Math.min(requestedPage, Math.max(1, Math.ceil(totalCount / pageSize)));
    const result = page === 1 ? rows : await withReportRpcDiagnostics("payments", "search_payment_report", () =>
      supabase.rpc("search_payment_report", { ...args, p_page: page }));
    if (result.error || !result.data) return invalid("Payment reports could not be loaded.");
    return available({ summary: summary.data[0], breakdown: breakdown.data, rows: result.data as ReportRow[], page, pageCount: Math.ceil(totalCount / pageSize), totalCount,
      filters: { from: typeof input.from === "string" ? input.from : "", through: typeof input.through === "string" ? input.through : "", officerId: officerId ?? "", issuerId: issuerId ?? "", violationId: violationId ?? "", status: status ?? "", method: method ?? "" } });
  } catch { return invalid("Payment reports could not be loaded. Confirm the Phase 9 migration is applied."); }
}

export type IncidentReportFilters = ReportFilters & { roadId?: unknown; type?: unknown; status?: unknown; officerId?: unknown };
export async function getIncidentReport(input: IncidentReportFilters) {
  const dates = dateParams(input);
  const roadId = parseOptionalUuid(input.roadId);
  const officerId = parseOptionalUuid(input.officerId);
  const type = parseIncidentType(input.type);
  const status = parseIncidentStatus(input.status);
  if (dates.error) return invalid(dates.error);
  if (roadId === undefined || officerId === undefined || type === undefined || status === undefined) return invalid("One or more incident filters are invalid.");
  try {
    const supabase = await createSupabaseServerClient();
    const selectPage = (requestedPage: number) => {
      let query = supabase.from("traffic_incidents").select("*", { count: "exact" });
      if (dates.start) query = query.gte("reported_at", dates.start);
      if (dates.end) query = query.lt("reported_at", dates.end);
      if (roadId) query = query.eq("road_id", roadId);
      if (officerId) query = query.eq("reporting_officer_id", officerId);
      if (type) query = query.eq("incident_type", type);
      if (status) query = query.eq("status", status);
      return query.order("reported_at", { ascending: false }).order("id", { ascending: false })
        .range((requestedPage - 1) * pageSize, requestedPage * pageSize - 1);
    };
    const pageRequested = normalizeReportPage(input.page);
    const initial = await selectPage(pageRequested);
    if (initial.error || !initial.data) return invalid("Incident reports could not be loaded.");
    let data = initial.data;
    const totalCount = initial.count ?? 0;
    const page = Math.min(pageRequested, Math.max(1, Math.ceil(totalCount / pageSize)));
    if (page !== pageRequested) {
      const result = await selectPage(page);
      if (result.error || !result.data) return invalid("Incident reports could not be loaded.");
      data = result.data;
    }
    const typedRows: TrafficIncidentRow[] = data;
    const summary = await supabase.rpc("get_incident_report_summary", { p_start: dates.start ?? null, p_end: dates.end ?? null,
      p_road_id: roadId, p_officer_id: officerId, p_type: type, p_status: status });
    if (summary.error || !summary.data) return invalid("Incident report totals could not be loaded.");
    return available({ rows: typedRows, page, pageCount: Math.ceil(totalCount / pageSize), totalCount, summary: summary.data[0],
      filters: { from: typeof input.from === "string" ? input.from : "", through: typeof input.through === "string" ? input.through : "", roadId: roadId ?? "", officerId: officerId ?? "", type: type ?? "", status: status ?? "" } });
  } catch { return invalid("Incident reports could not be loaded."); }
}

export type AuditFilters = ReportFilters & { actorId?: unknown; action?: unknown; entityType?: unknown; entityId?: unknown; search?: unknown };
export async function getAuditReport(input: AuditFilters) {
  const dates = dateParams(input);
  const actorId = parseOptionalUuid(input.actorId);
  const entityId = parseOptionalUuid(input.entityId);
  if (dates.error) return invalid(dates.error);
  if (actorId === undefined || entityId === undefined) return invalid("Choose valid actor and affected-record identifiers.");
  try {
    const supabase = await createSupabaseServerClient();
    const requestedPage = normalizeReportPage(input.page);
    const args = {
      p_start: dates.start ?? null, p_end: dates.end ?? null, p_actor_id: actorId,
      p_action: normalizeReportSearch(input.action), p_entity_type: normalizeReportSearch(input.entityType), p_entity_id: entityId,
      p_search: normalizeReportSearch(input.search), p_page: 1, p_page_size: pageSize,
    };
    const { data, error } = await supabase.rpc("search_activity_logs", args);
    if (error || !data) return invalid("Audit history could not be loaded. Confirm the Phase 9 migration is applied.");
    const totalCount = Number(data[0]?.total_count ?? 0);
    const page = Math.min(requestedPage, Math.max(1, Math.ceil(totalCount / pageSize)));
    let resultData = data;
    if (page !== 1) {
      const result = await supabase.rpc("search_activity_logs", { ...args, p_page: page });
      if (result.error || !result.data) return invalid("Audit history could not be loaded.");
      resultData = result.data;
    }
    return available({ rows: resultData as unknown as ReportRow[], page, totalCount, pageCount: Math.ceil(totalCount / pageSize),
      filters: { from: typeof input.from === "string" ? input.from : "", through: typeof input.through === "string" ? input.through : "", actorId: actorId ?? "", action: normalizeReportSearch(input.action) ?? "", entityType: normalizeReportSearch(input.entityType) ?? "", entityId: entityId ?? "", search: normalizeReportSearch(input.search) ?? "" } });
  } catch { return invalid("Audit history could not be loaded."); }
}
