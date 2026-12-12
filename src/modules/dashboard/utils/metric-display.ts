import type { DashboardQueryResult } from "../types/dashboard";

export function formatDashboardMetric(result: DashboardQueryResult<number | string>): string {
  if (result.state === "available") {
    return typeof result.data === "number" ? result.data.toLocaleString("en-NG") : result.data;
  }

  return "Unavailable";
}

export function getDashboardMetricMessage(result: DashboardQueryResult<number | string>): string {
  if (result.state === "available") {
    return "Current records";
  }

  return result.message;
}
