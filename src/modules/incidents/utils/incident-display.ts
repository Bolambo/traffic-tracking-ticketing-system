import type { TrafficIncidentRow, TrafficIncidentType } from "@/types/database";

export type IncidentEvidenceDisplay = {
  label: string;
  url: string | null;
};

export type IncidentDisplay = Omit<TrafficIncidentRow, "evidence_paths"> & {
  evidence: IncidentEvidenceDisplay[];
};

const incidentTypeLabels: Record<TrafficIncidentType, string> = {
  accident: "Accident",
  vehicle_breakdown: "Vehicle Breakdown",
  road_obstruction: "Road Obstruction",
  road_closure: "Road Closure",
  other_traffic_disruption: "Other Traffic Disruption",
};

export function getIncidentTypeLabel(type: TrafficIncidentType): string {
  return incidentTypeLabels[type];
}

export function getEvidenceLabel(path: string, index: number): string {
  const extension = path.split(".").at(-1)?.toLocaleUpperCase() || "IMAGE";
  return `Evidence ${index + 1} (${extension})`;
}
