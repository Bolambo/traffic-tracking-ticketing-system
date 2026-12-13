import "server-only";

import type { RoadConditionStatusRow, RoadRow, TrafficReportFreshnessRow } from "@/types/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getRoadHistoryPageCount, ROAD_HISTORY_PAGE_SIZE } from "../utils/road-history-pagination";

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
      return { state: "error", message: "Road records could not be loaded. Check the Phase 4 and Phase 5 database migrations." };
    }

    return { state: "available", data };
  } catch {
    return { state: "error", message: "Road records could not be loaded. Check the Phase 4 and Phase 5 database migrations." };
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
      return { state: "error", message: "Road condition could not be loaded. Check the Phase 4 and Phase 5 database migrations." };
    }

    return { state: "available", data };
  } catch {
    return { state: "error", message: "Road condition could not be loaded. Check the Phase 4 and Phase 5 database migrations." };
  }
}

export async function getTrafficReportHistoryByRoadId(
  roadId: string,
  page: number,
): Promise<RoadQueryResult<{ reports: TrafficReportFreshnessRow[]; totalCount: number; page: number }>> {
  try {
    const supabase = await createSupabaseServerClient();
    const selectHistoryPage = (requestedPage: number) => supabase
      .from("traffic_report_freshness")
      .select("id, road_id, condition, submitted_at, validity_minutes, expires_at, reporting_officer_id, description, is_demo, evaluated_at, freshness_status, next_transition_at", { count: "exact" })
      .eq("road_id", roadId)
      .order("submitted_at", { ascending: false })
      .order("id", { ascending: false })
      .range((requestedPage - 1) * ROAD_HISTORY_PAGE_SIZE, requestedPage * ROAD_HISTORY_PAGE_SIZE - 1);

    let selectedPage = page;
    let query = await selectHistoryPage(selectedPage);
    const totalCount = query.count ?? 0;
    const pageCount = getRoadHistoryPageCount(totalCount);
    if (pageCount > 0 && selectedPage > pageCount) {
      selectedPage = pageCount;
      query = await selectHistoryPage(selectedPage);
    }

    if (query.error || !query.data) {
      return { state: "error", message: "Traffic observation history could not be loaded." };
    }

    return { state: "available", data: { reports: query.data, totalCount, page: selectedPage } };
  } catch {
    return { state: "error", message: "Traffic observation history could not be loaded." };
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
