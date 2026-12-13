import type { TrafficReportRow } from "@/types/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DashboardActivity, DashboardMetricKey, DashboardOverview, DashboardQueryResult } from "../types/dashboard";
import { countRoadConditions } from "@/modules/roads/utils/current-condition";
import { toTrafficReportDisplay } from "@/modules/roads/utils/traffic-report-display";

function unavailable(message: string): DashboardQueryResult<never> {
  return { state: "unavailable", message };
}

function failed(message: string): DashboardQueryResult<never> {
  return { state: "error", message };
}

function unavailableOverview(message: string): DashboardOverview {
  const roadResult = failed(message);
  const incidentResult = unavailable("Incident records are not part of Phase 4.");
  const ticketResult = unavailable("Ticket and payment records are not part of Phase 4.");
  const metrics: Record<DashboardMetricKey, DashboardQueryResult<number | string>> = {
    monitoredRoads: roadResult,
    freeFlowingRoads: roadResult,
    moderateRoads: roadResult,
    heavyRoads: roadResult,
    blockedRoads: roadResult,
    expiredOrUnknownRoads: roadResult,
    activeIncidents: incidentResult,
    totalTickets: ticketResult,
    paidTickets: ticketResult,
    unpaidTickets: ticketResult,
    finesCollected: unavailable("Payment records are not part of Phase 4."),
  };

  return {
    metrics,
    latestTrafficReport: roadResult,
    latestTrafficReportDescription: roadResult,
    lastDataUpdate: roadResult,
    roadConditions: roadResult,
    activeIncidentSummary: incidentResult,
    recentTickets: ticketResult,
    recentPayments: unavailable("Payment records are not part of Phase 4."),
    recentActivity: roadResult,
  };
}

function formatCondition(condition: string) {
  return condition.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function createUnavailableModuleResults() {
  const incident = unavailable("Incident records are not part of Phase 4.");
  const tickets = unavailable("Ticket records are not part of Phase 4.");

  return {
    activeIncidents: incident,
    activeIncidentSummary: incident,
    totalTickets: tickets,
    paidTickets: tickets,
    unpaidTickets: tickets,
    recentTickets: tickets,
    recentPayments: unavailable("Payment records are not part of Phase 4."),
    finesCollected: unavailable("Payment records are not part of Phase 4."),
  };
}

export async function getDashboardOverview(): Promise<DashboardOverview> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: roads, error: roadError } = await supabase
      .from("road_condition_status")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (roadError || !roads) {
      return unavailableOverview("Road and traffic data could not be loaded. Confirm the Phase 4 migrations are applied and retry.");
    }

    const reportsResult = roads.length === 0
      ? { data: [] as TrafficReportRow[], error: null }
      : await supabase
          .from("traffic_reports")
          .select("id, road_id, condition, submitted_at, reporting_officer_id, description, is_demo")
          .in("road_id", roads.map((road) => road.id))
          .order("submitted_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(10);

    if (reportsResult.error || !reportsResult.data) {
      return unavailableOverview("Traffic observations could not be loaded. Confirm the Phase 4 migrations are applied and retry.");
    }

    const latestReports = reportsResult.data;
    const roadNames = new Map(roads.map((road) => [road.id, road]));
    const recentActivity: DashboardActivity[] = latestReports.flatMap((report) => {
      const road = roadNames.get(report.road_id);
      return road
        ? [toTrafficReportDisplay(report, road)]
        : [];
    });
    const counts = countRoadConditions(roads);
    const latestReport = latestReports[0];
    const latestReportRoad = latestReport ? roadNames.get(latestReport.road_id) : null;
    const noReportsMessage = roads.length === 0
      ? "No active monitored roads are recorded."
      : "No observations have been submitted yet.";
    const reportMessage = latestReport && latestReportRoad
      ? `${formatCondition(latestReport.condition)} on ${latestReportRoad.name} (${latestReportRoad.road_code}), submitted ${formatTimestamp(latestReport.submitted_at)}.`
      : noReportsMessage;
    const latestReportDisplay = latestReport && latestReportRoad
      ? toTrafficReportDisplay(latestReport, latestReportRoad)
      : null;
    const latestUpdateMessage = latestReport
      ? formatTimestamp(latestReport.submitted_at)
      : noReportsMessage;
    const modules = createUnavailableModuleResults();

    return {
      metrics: {
        monitoredRoads: { state: "available", data: roads.length },
        freeFlowingRoads: { state: "available", data: counts.free_flowing },
        moderateRoads: { state: "available", data: counts.moderate },
        heavyRoads: { state: "available", data: counts.heavy },
        blockedRoads: { state: "available", data: counts.blocked },
        expiredOrUnknownRoads: { state: "available", data: counts.unknown },
        activeIncidents: modules.activeIncidents,
        totalTickets: modules.totalTickets,
        paidTickets: modules.paidTickets,
        unpaidTickets: modules.unpaidTickets,
        finesCollected: modules.finesCollected,
      },
      latestTrafficReport: { state: "available", data: reportMessage },
      latestTrafficReportDescription: {
        state: "available",
        data: latestReportDisplay?.description ?? null,
      },
      lastDataUpdate: { state: "available", data: latestUpdateMessage },
      roadConditions: { state: "available", data: roads },
      activeIncidentSummary: modules.activeIncidentSummary,
      recentTickets: modules.recentTickets,
      recentPayments: modules.recentPayments,
      recentActivity: { state: "available", data: recentActivity },
    };
  } catch {
    return unavailableOverview("Dashboard data could not be loaded. Confirm that Supabase is configured and the Phase 4 migrations are applied.");
  }
}
