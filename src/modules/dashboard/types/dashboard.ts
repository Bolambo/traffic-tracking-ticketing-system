import type { RoadConditionStatusRow } from "@/types/database";
import type { TrafficReportDisplay } from "@/modules/roads/utils/traffic-report-display";
import type { IncidentDashboardEntry } from "@/modules/incidents/queries/incidents";
import type { PaymentDisplayRow, TicketDisplayRow } from "@/types/database";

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
  recentTickets: DashboardQueryResult<readonly TicketDisplayRow[]>;
  recentPayments: DashboardQueryResult<readonly PaymentDisplayRow[]>;
  recentActivity: DashboardQueryResult<readonly DashboardActivity[]>;
};

export type DashboardActivity = TrafficReportDisplay;
