import type { RoadConditionStatusRow, RoadRow, TrafficCondition, TrafficReportRow } from "@/types/database";

export type RoadInput = {
  roadCode: string;
  name: string;
  area: string;
  description: string;
  roadType: string;
  latitude: number;
  longitude: number;
};

export type RoadCondition = RoadConditionStatusRow;

export type TrafficReportInput = {
  roadId: string;
  condition: TrafficCondition;
  description: string | null;
};

export type RoadManagementRecord = RoadRow;
export type CurrentReportRecord = TrafficReportRow;
