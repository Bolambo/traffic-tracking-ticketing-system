import type { RoadConditionStatusRow, TrafficReportFreshnessRow } from "@/types/database";

export type TrafficReportDisplay = {
  id: string;
  roadName: string;
  roadCode: string;
  condition: TrafficReportFreshnessRow["condition"];
  submittedAt: string;
  evaluatedAt: string;
  freshnessStatus: TrafficReportFreshnessRow["freshness_status"];
  description: string | null;
  isDemo: boolean;
};

export function toTrafficReportDisplay(
  report: Pick<TrafficReportFreshnessRow, "id" | "condition" | "submitted_at" | "evaluated_at" | "freshness_status" | "description" | "is_demo">,
  road: Pick<RoadConditionStatusRow, "name" | "road_code">,
): TrafficReportDisplay {
  const description = report.description?.trim() || null;

  return {
    id: report.id,
    roadName: road.name,
    roadCode: road.road_code,
    condition: report.condition,
    submittedAt: report.submitted_at,
    evaluatedAt: report.evaluated_at,
    freshnessStatus: report.freshness_status,
    description,
    isDemo: report.is_demo,
  };
}
