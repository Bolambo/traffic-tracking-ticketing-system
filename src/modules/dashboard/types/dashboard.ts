import type { RoadConditionStatusRow } from "@/types/database";
import type { TrafficReportDisplay } from "@/modules/roads/utils/traffic-report-display";
import type { IncidentDashboardEntry } from "@/modules/incidents/queries/incidents";

export type DashboardQueryResult<T> =
  | { state: "available"; data: T }
  | { state: "unavailable"; message: string }
  | { state: "error"; message: string };

export type DashboardMetricKey =
  | "monitoredRoads"
  | "freeFlowingRoads"
  | "moderateRoads"
  | "heavyRoads"
  | "blockedRoads"
  | "expiredOrUnknownRoads"
  | "activeIncidents"
  | "totalTickets"
  | "paidTickets"
  | "unpaidTickets"
  | "finesCollected";

export type DashboardOverview = {
  metrics: Record<DashboardMetricKey, DashboardQueryResult<number | string>>;
  latestTrafficReport: DashboardQueryResult<string>;
  latestTrafficReportDescription: DashboardQueryResult<string | null>;
  lastDataUpdate: DashboardQueryResult<string>;
  roadConditions: DashboardQueryResult<readonly RoadConditionStatusRow[]>;
  activeIncidentSummary: DashboardQueryResult<readonly IncidentDashboardEntry[]>;
  recentTickets: DashboardQueryResult<readonly string[]>;
  recentPayments: DashboardQueryResult<readonly string[]>;
  recentActivity: DashboardQueryResult<readonly DashboardActivity[]>;
};

export type DashboardActivity = TrafficReportDisplay;
