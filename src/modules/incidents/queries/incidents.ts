import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TrafficIncidentRow, TrafficIncidentStatus } from "@/types/database";
import { getEvidenceLabel, type IncidentDisplay } from "../utils/incident-display";

export type IncidentQueryResult<T> =
  | { state: "available"; data: T }
  | { state: "error"; message: string };

export type IncidentDashboardEntry = Pick<
  TrafficIncidentRow,
  "id" | "incident_type" | "road_code" | "road_name" | "description" | "reporting_officer_name" | "reported_at"
>;

export type IncidentDashboardResult = IncidentQueryResult<{
  count: number;
  incidents: IncidentDashboardEntry[];
}>;

async function addEvidenceLinks(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  incidents: readonly TrafficIncidentRow[],
): Promise<IncidentDisplay[]> {
  const paths = incidents.flatMap((incident) => incident.evidence_paths);
  const links = new Map<string, string>();

  if (paths.length > 0) {
    const { data } = await supabase.storage
      .from("traffic-incident-evidence")
      .createSignedUrls(paths, 300);

    for (const signed of data ?? []) {
      if (signed.path && signed.signedUrl) links.set(signed.path, signed.signedUrl);
    }
  }

  return incidents.map((incident) => ({
    ...incident,
    evidence: incident.evidence_paths.map((path, index) => ({
      label: getEvidenceLabel(path, index),
      url: links.get(path) ?? null,
    })),
  }));
}

export async function getIncidentsByStatus(
  status: TrafficIncidentStatus,
): Promise<IncidentQueryResult<IncidentDisplay[]>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("traffic_incidents")
      .select("*")
      .eq("status", status)
      .order("reported_at", { ascending: false })
      .order("id", { ascending: false });

    if (error || !data) return { state: "error", message: "Incident records could not be loaded." };
    return { state: "available", data: await addEvidenceLinks(supabase, data) };
  } catch {
    return { state: "error", message: "Incident records could not be loaded." };
  }
}

export async function getIncidentById(
  incidentId: string,
): Promise<IncidentQueryResult<IncidentDisplay | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("traffic_incidents")
      .select("*")
      .eq("id", incidentId)
      .maybeSingle();

    if (error) return { state: "error", message: "Incident details could not be loaded." };
    if (!data) return { state: "available", data: null };

    const [incident] = await addEvidenceLinks(supabase, [data]);
    return { state: "available", data: incident };
  } catch {
    return { state: "error", message: "Incident details could not be loaded." };
  }
}

export async function getIncidentResolutionTarget(
  incidentId: string,
): Promise<IncidentQueryResult<Pick<TrafficIncidentRow, "reporting_officer_id" | "status"> | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("traffic_incidents")
      .select("reporting_officer_id, status")
      .eq("id", incidentId)
      .maybeSingle();

    if (error) return { state: "error", message: "The incident could not be verified for resolution." };
    return { state: "available", data };
  } catch {
    return { state: "error", message: "The incident could not be verified for resolution." };
  }
}

export async function getActiveIncidentDashboardData(): Promise<IncidentDashboardResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error, count } = await supabase
      .from("traffic_incidents")
      .select("id, incident_type, road_code, road_name, description, reporting_officer_name, reported_at", { count: "exact" })
      .eq("status", "active")
      .order("reported_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(3);

    if (error || !data) return { state: "error", message: "Active incidents could not be loaded." };
    return { state: "available", data: { count: count ?? data.length, incidents: data } };
  } catch {
    return { state: "error", message: "Active incidents could not be loaded." };
  }
}
