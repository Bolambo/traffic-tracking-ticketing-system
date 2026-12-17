import type { TrafficReportFreshnessRow } from "@/types/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DashboardActivity, DashboardMetricKey, DashboardOverview, DashboardQueryResult } from "../types/dashboard";
import { countRoadConditions } from "@/modules/roads/utils/current-condition";
import { toTrafficReportDisplay } from "@/modules/roads/utils/traffic-report-display";
import type { AppRole } from "@/types/database";
import { getActiveIncidentDashboardData } from "@/modules/incidents/queries/incidents";
import { getTicketDashboardData } from "@/modules/tickets/queries/tickets";
import { getPaymentDashboardData } from "@/modules/payments/queries/payments";
import { formatViolationFine } from "@/modules/violations/utils/violation-display";

function unavailable(message: string): DashboardQueryResult<never> {
  return { state: "unavailable", message };
}

function failed(message: string): DashboardQueryResult<never> {
  return { state: "error", message };
}

function unavailableOverview(message: string): DashboardOverview {
  const roadResult = failed(message);
  const incidentResult = unavailable("Incident data could not be loaded with the road dashboard.");
  const ticketResult = unavailable("Ticket records could not be loaded with the dashboard data.");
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
    finesCollected: unavailable("Payment records could not be loaded with the dashboard."),
  };

  return {
    metrics,
    latestTrafficReport: roadResult,
    latestTrafficReportDescription: roadResult,
    lastDataUpdate: roadResult,
    roadConditions: roadResult,
    activeIncidentSummary: incidentResult,
    recentTickets: ticketResult,
    recentPayments: unavailable("Payment records could not be loaded with the dashboard."),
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

export async function getDashboardOverview(role: AppRole): Promise<DashboardOverview> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: roads, error: roadError } = await supabase
      .from("road_condition_status")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (roadError || !roads) {
      return unavailableOverview("Road and traffic data could not be loaded. Confirm the Phase 4 and Phase 5 migrations are applied and retry.");
    }

    const reportsResult = roads.length === 0
      ? { data: [] as TrafficReportFreshnessRow[], error: null }
      : await supabase
          .from("traffic_report_freshness")
          .select("id, road_id, condition, submitted_at, validity_minutes, expires_at, reporting_officer_id, description, is_demo, evaluated_at, freshness_status, next_transition_at")
          .in("road_id", roads.map((road) => road.id))
          .order("submitted_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(10);

    if (reportsResult.error || !reportsResult.data) {
      return unavailableOverview("Traffic observations could not be loaded. Confirm the Phase 5 freshness migration is applied and retry.");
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
    const ticketData = await getTicketDashboardData();
    const paymentData = role === "traffic_officer" ? null : await getPaymentDashboardData();
    const finesCollected: DashboardQueryResult<number | string> = role === "traffic_officer"
      ? unavailable("Payment totals are restricted to Administrators and Finance Officers.")
      : paymentData?.state === "available"
        ? { state: "available", data: formatViolationFine(paymentData.data.collectedTotal) }
        : { state: "error", message: paymentData?.message ?? "Payment totals are unavailable." };
    const recentPayments: DashboardOverview["recentPayments"] = role === "traffic_officer"
      ? unavailable("Payment records are restricted to Administrators and Finance Officers.")
      : paymentData?.state === "available"
        ? { state: "available", data: paymentData.data.recent }
        : { state: "error", message: paymentData?.message ?? "Payment records are unavailable." };
    const ticketMetrics: Record<"totalTickets" | "paidTickets" | "unpaidTickets", DashboardQueryResult<number>> = ticketData.state === "available"
      ? {
          totalTickets: { state: "available", data: ticketData.data.total },
          paidTickets: { state: "available", data: ticketData.data.paid },
          unpaidTickets: { state: "available", data: ticketData.data.unpaid },
        }
      : {
          totalTickets: { state: "error", message: ticketData.message },
          paidTickets: { state: "error", message: ticketData.message },
          unpaidTickets: { state: "error", message: ticketData.message },
        };
    const incidents = role === "finance_officer"
      ? unavailable("Incident information is not available to Finance Officers.")
      : await getActiveIncidentDashboardData();
    const activeIncidentCount: DashboardQueryResult<number> = incidents.state === "available"
      ? { state: "available", data: incidents.data.count }
      : incidents;
    const activeIncidentSummary: DashboardOverview["activeIncidentSummary"] = incidents.state === "available"
      ? { state: "available", data: incidents.data.incidents }
      : incidents;

    return {
      metrics: {
        monitoredRoads: { state: "available", data: roads.length },
        freeFlowingRoads: { state: "available", data: counts.free_flowing },
        moderateRoads: { state: "available", data: counts.moderate },
        heavyRoads: { state: "available", data: counts.heavy },
        blockedRoads: { state: "available", data: counts.blocked },
        expiredOrUnknownRoads: { state: "available", data: counts.unknown },
        activeIncidents: activeIncidentCount,
        ...ticketMetrics,
        finesCollected,
      },
      latestTrafficReport: { state: "available", data: reportMessage },
      latestTrafficReportDescription: {
        state: "available",
        data: latestReportDisplay?.description ?? null,
      },
      lastDataUpdate: { state: "available", data: latestUpdateMessage },
      roadConditions: { state: "available", data: roads },
      activeIncidentSummary,
      recentTickets: ticketData.state === "available"
        ? ticketData.data.recent.state === "available"
          ? { state: "available", data: ticketData.data.recent.data }
          : { state: "error", message: ticketData.data.recent.message }
        : { state: "error", message: ticketData.message },
      recentPayments,
      recentActivity: { state: "available", data: recentActivity },
    };
  } catch {
    return unavailableOverview("Dashboard data could not be loaded. Confirm that Supabase is configured and the Phase 4 and Phase 5 migrations are applied.");
  }
}
