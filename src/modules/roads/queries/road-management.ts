import "server-only";

import type { RoadConditionStatusRow, RoadRow, TrafficReportRow } from "@/types/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type RoadQueryResult<T> =
  | { state: "available"; data: T }
  | { state: "error"; message: string };

export async function getRoadDirectory(): Promise<RoadQueryResult<RoadConditionStatusRow[]>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("road_condition_status")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      return { state: "error", message: "Road records could not be loaded. Check the Phase 4 database migrations." };
    }

    return { state: "available", data };
  } catch {
    return { state: "error", message: "Road records could not be loaded. Check the Phase 4 database migrations." };
  }
}

export async function getRoadById(
  roadId: string,
): Promise<RoadQueryResult<Omit<RoadRow, "created_by" | "updated_by"> | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("roads")
      .select("id, road_code, name, area, description, road_type, latitude, longitude, is_active, created_at, updated_at")
      .eq("id", roadId)
      .maybeSingle();

    if (error) {
      return { state: "error", message: "Road details could not be loaded. Check the Phase 4 database migration." };
    }

    return { state: "available", data };
  } catch {
    return { state: "error", message: "Road details could not be loaded. Check the Phase 4 database migration." };
  }
}

export async function getRoadConditionById(roadId: string): Promise<RoadQueryResult<RoadConditionStatusRow | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("road_condition_status")
      .select("*")
      .eq("id", roadId)
      .maybeSingle();

    if (error) {
      return { state: "error", message: "Road condition could not be loaded. Check the Phase 4 database migrations." };
    }

    return { state: "available", data };
  } catch {
    return { state: "error", message: "Road condition could not be loaded. Check the Phase 4 database migrations." };
  }
}

export async function getLatestTrafficReportByRoadId(roadId: string): Promise<RoadQueryResult<TrafficReportRow | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("traffic_reports")
      .select("id, road_id, condition, submitted_at, reporting_officer_id, description, is_demo")
      .eq("road_id", roadId)
      .order("submitted_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return { state: "error", message: "The latest traffic observation could not be loaded." };
    }

    return { state: "available", data };
  } catch {
    return { state: "error", message: "The latest traffic observation could not be loaded." };
  }
}

export async function getActiveRoadOptions(): Promise<RoadQueryResult<Array<Pick<RoadRow, "id" | "road_code" | "name" | "area">>>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("roads")
      .select("id, road_code, name, area")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) {
      return { state: "error", message: "Active roads could not be loaded. Check the Phase 4 database migration." };
    }

    return { state: "available", data };
  } catch {
    return { state: "error", message: "Active roads could not be loaded. Check the Phase 4 database migration." };
  }
}
