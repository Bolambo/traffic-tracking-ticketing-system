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
  lastDataUpdate: DashboardQueryResult<string>;
  roadConditions: DashboardQueryResult<readonly string[]>;
  activeIncidentSummary: DashboardQueryResult<string>;
  recentTickets: DashboardQueryResult<readonly string[]>;
  recentPayments: DashboardQueryResult<readonly string[]>;
  recentActivity: DashboardQueryResult<readonly string[]>;
};
