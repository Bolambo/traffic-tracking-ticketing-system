import type { AppRole, TrafficIncidentRow } from "@/types/database";

export type IncidentActor = {
  id: string;
  role: AppRole;
  is_active: boolean;
};

type IncidentResolutionTarget = Pick<TrafficIncidentRow, "reporting_officer_id" | "status">;
type IncidentViewTarget = Pick<TrafficIncidentRow, "reporting_officer_id">;

export function canAccessIncidents(actor: IncidentActor | null | undefined): boolean {
  return actor?.is_active === true
    && (actor.role === "administrator" || actor.role === "traffic_officer");
}

export function canCreateIncidents(actor: IncidentActor | null | undefined): boolean {
  return canAccessIncidents(actor);
}

export function canViewIncident(
  actor: IncidentActor | null | undefined,
  incident: IncidentViewTarget | null | undefined,
): boolean {
  if (!actor || !canAccessIncidents(actor) || !incident) return false;
  return actor.role === "administrator" || incident.reporting_officer_id === actor.id;
}

export function canResolveIncident(
  actor: IncidentActor | null | undefined,
  incident: IncidentResolutionTarget | null | undefined,
): boolean {
  if (!actor || !canAccessIncidents(actor) || incident?.status !== "active") return false;
  return actor.role === "administrator" || incident.reporting_officer_id === actor.id;
}
