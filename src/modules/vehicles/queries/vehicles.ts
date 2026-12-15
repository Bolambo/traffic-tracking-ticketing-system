import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RegistryQueryResult } from "@/lib/registry-directory";
import {
  clampRegistryPage,
  makeIlikePattern,
  parseRegistryPage,
  REGISTRY_PAGE_SIZE,
} from "@/lib/registry-directory";
import { normalizeVehicleRegistrationNumber } from "../schemas/vehicle-input";
import type { OffenderRow, VehicleRow } from "@/types/database";

export type VehicleSearch = {
  registration?: unknown;
  type?: unknown;
  make?: unknown;
  model?: unknown;
  page?: unknown;
};

export type VehicleDirectoryItem = Pick<VehicleRow,
  "id" | "registration_number" | "vehicle_type" | "make" | "model" | "colour" | "offender_id" | "created_by" | "created_at"
> & { offender_name: string | null };

export type VehicleDirectoryData = {
  items: VehicleDirectoryItem[];
  filters: { registration: string; type: string; make: string; model: string };
  page: number;
  pageCount: number;
  totalCount: number;
};

function readFilter(value: unknown, maxLength = 80): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function getVehicleDirectory(search: VehicleSearch): Promise<RegistryQueryResult<VehicleDirectoryData>> {
  const registration = normalizeVehicleRegistrationNumber(readFilter(search.registration));
  const filters = {
    registration,
    type: readFilter(search.type),
    make: readFilter(search.make),
    model: readFilter(search.model),
  };
  const requestedPage = parseRegistryPage(search.page);

  try {
    const supabase = await createSupabaseServerClient();
    const selectPage = (page: number) => {
      let query = supabase
        .from("vehicles")
        .select("id, registration_number, vehicle_type, make, model, colour, offender_id, created_by, created_at", { count: "exact" })
        .order("registration_number", { ascending: true })
        .range((page - 1) * REGISTRY_PAGE_SIZE, page * REGISTRY_PAGE_SIZE - 1);
      if (filters.registration) query = query.ilike("registration_number", makeIlikePattern(filters.registration));
      if (filters.type) query = query.ilike("vehicle_type", makeIlikePattern(filters.type));
      if (filters.make) query = query.ilike("make", makeIlikePattern(filters.make));
      if (filters.model) query = query.ilike("model", makeIlikePattern(filters.model));
      return query;
    };

    let page = requestedPage;
    let result = await selectPage(page);
    if (result.error || !result.data) {
      return { state: "error", message: "Vehicle records could not be loaded. Check the Phase 6 database migration and your access." };
    }
    const totalCount = result.count ?? 0;
    const pageCount = Math.ceil(totalCount / REGISTRY_PAGE_SIZE);
    page = clampRegistryPage(page, totalCount);
    if (page !== requestedPage) result = await selectPage(page);
    if (result.error || !result.data) {
      return { state: "error", message: "Vehicle records could not be loaded. Check the Phase 6 database migration and your access." };
    }

    const offenderIds = [...new Set(result.data.flatMap((vehicle) => vehicle.offender_id ? [vehicle.offender_id] : []))];
    let offenderNames = new Map<string, string>();
    if (offenderIds.length) {
      const { data: offenders, error } = await supabase.from("offenders").select("id, full_name").in("id", offenderIds);
      if (error || !offenders) {
        return { state: "error", message: "Associated offender names could not be loaded. Please retry." };
      }
      offenderNames = new Map(offenders.map((offender) => [offender.id, offender.full_name]));
    }

    return {
      state: "available",
      data: {
        items: result.data.map((vehicle) => ({
          ...vehicle,
          offender_name: vehicle.offender_id ? offenderNames.get(vehicle.offender_id) ?? "Associated offender unavailable" : null,
        })),
        filters,
        page,
        pageCount,
        totalCount,
      },
    };
  } catch {
    return { state: "error", message: "Vehicle records could not be loaded. Check the Phase 6 database migration and your access." };
  }
}

export async function getVehicleById(id: string): Promise<RegistryQueryResult<VehicleRow | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("vehicles").select("*").eq("id", id).maybeSingle();
    if (error) return { state: "error", message: "Vehicle details could not be loaded. Please retry." };
    return { state: "available", data };
  } catch {
    return { state: "error", message: "Vehicle details could not be loaded. Please retry." };
  }
}

export async function getOffenderOptions(): Promise<RegistryQueryResult<Array<Pick<OffenderRow, "id" | "full_name">>>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("offenders")
      .select("id, full_name")
      .order("full_name", { ascending: true });
    if (error || !data) return { state: "error", message: "The offender list is currently unavailable. A vehicle can still be registered without an association." };
    return { state: "available", data };
  } catch {
    return { state: "error", message: "The offender list is currently unavailable. A vehicle can still be registered without an association." };
  }
}

export async function getOffenderName(id: string): Promise<RegistryQueryResult<Pick<OffenderRow, "id" | "full_name"> | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("offenders").select("id, full_name").eq("id", id).maybeSingle();
    if (error) return { state: "error", message: "The associated offender could not be loaded." };
    return { state: "available", data };
  } catch {
    return { state: "error", message: "The associated offender could not be loaded." };
  }
}
