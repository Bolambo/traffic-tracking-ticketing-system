import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { clampRegistryPage, makeIlikePattern, parseRegistryPage, REGISTRY_PAGE_SIZE, type RegistryQueryResult } from "@/lib/registry-directory";
import type { OffenderRow, VehicleRow } from "@/types/database";

export type OffenderSearch = { name?: unknown; phone?: unknown; licence?: unknown; page?: unknown };
export type OffenderDirectoryData = {
  items: Array<Pick<OffenderRow, "id" | "full_name" | "created_by" | "created_at">>;
  filters: { name: string; phone: string; licence: string };
  page: number;
  pageCount: number;
  totalCount: number;
};

function readFilter(value: unknown, maxLength = 120): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function getOffenderDirectory(search: OffenderSearch): Promise<RegistryQueryResult<OffenderDirectoryData>> {
  const filters = {
    name: readFilter(search.name),
    phone: readFilter(search.phone, 40),
    licence: readFilter(search.licence, 80),
  };
  const requestedPage = parseRegistryPage(search.page);

  try {
    const supabase = await createSupabaseServerClient();
    const selectPage = (page: number) => {
      let query = supabase
        .from("offenders")
        .select("id, full_name, created_by, created_at", { count: "exact" })
        .order("full_name", { ascending: true })
        .order("id", { ascending: true })
        .range((page - 1) * REGISTRY_PAGE_SIZE, page * REGISTRY_PAGE_SIZE - 1);
      if (filters.name) query = query.ilike("full_name", makeIlikePattern(filters.name));
      if (filters.phone) query = query.ilike("phone", makeIlikePattern(filters.phone));
      if (filters.licence) query = query.ilike("driver_license_number", makeIlikePattern(filters.licence));
      return query;
    };

    let page = requestedPage;
    let result = await selectPage(page);
    if (result.error || !result.data) {
      return { state: "error", message: "Offender records could not be loaded. Check the Phase 6 database migration and your access." };
    }
    const totalCount = result.count ?? 0;
    const pageCount = Math.ceil(totalCount / REGISTRY_PAGE_SIZE);
    page = clampRegistryPage(page, totalCount);
    if (page !== requestedPage) result = await selectPage(page);
    if (result.error || !result.data) {
      return { state: "error", message: "Offender records could not be loaded. Check the Phase 6 database migration and your access." };
    }
    return { state: "available", data: { items: result.data, filters, page, pageCount, totalCount } };
  } catch {
    return { state: "error", message: "Offender records could not be loaded. Check the Phase 6 database migration and your access." };
  }
}

export async function getOffenderById(id: string): Promise<RegistryQueryResult<OffenderRow | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("offenders").select("*").eq("id", id).maybeSingle();
    if (error) return { state: "error", message: "Offender details could not be loaded. Please retry." };
    return { state: "available", data };
  } catch {
    return { state: "error", message: "Offender details could not be loaded. Please retry." };
  }
}

export async function getVehiclesForOffender(id: string): Promise<RegistryQueryResult<Array<Pick<VehicleRow, "id" | "registration_number" | "vehicle_type" | "make" | "model" | "colour">>>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("vehicles")
      .select("id, registration_number, vehicle_type, make, model, colour")
      .eq("offender_id", id)
      .order("registration_number", { ascending: true });
    if (error || !data) return { state: "error", message: "Associated vehicles could not be loaded." };
    return { state: "available", data };
  } catch {
    return { state: "error", message: "Associated vehicles could not be loaded." };
  }
}
