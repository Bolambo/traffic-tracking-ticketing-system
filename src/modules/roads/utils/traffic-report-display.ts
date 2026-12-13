import type { RoadConditionStatusRow, TrafficReportRow } from "@/types/database";

export type TrafficReportDisplay = {
  id: string;
  roadName: string;
  roadCode: string;
  condition: TrafficReportRow["condition"];
  submittedAt: string;
  description: string | null;
  isDemo: boolean;
};

export function toTrafficReportDisplay(
  report: Pick<TrafficReportRow, "id" | "condition" | "submitted_at" | "description" | "is_demo">,
  road: Pick<RoadConditionStatusRow, "name" | "road_code">,
): TrafficReportDisplay {
  const description = report.description?.trim() || null;

  return {
    id: report.id,
    roadName: road.name,
    roadCode: road.road_code,
    condition: report.condition,
    submittedAt: report.submitted_at,
    description,
    isDemo: report.is_demo,
  };
}
