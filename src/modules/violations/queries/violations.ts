import "server-only";

import { clampRegistryPage, makeIlikePattern, parseRegistryPage, REGISTRY_PAGE_SIZE } from "@/lib/registry-directory";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readViolationSearch } from "@/modules/violations/utils/violation-directory";
import type { ViolationEditableRecord } from "@/modules/violations/types/violation";
import type { ViolationTypeRow } from "@/types/database";

export type ViolationQueryResult<T> =
  | { state: "available"; data: T }
  | { state: "error"; message: string };

export type ViolationDirectoryData = {
  items: Array<Pick<ViolationTypeRow, "id" | "name" | "description" | "fine_amount" | "is_active">>;
  filters: { name: string };
  page: number;
  pageCount: number;
  totalCount: number;
};

const directoryError = "Violation categories could not be loaded. Confirm the database connection and your Administrator access.";

export async function getViolationDirectory(search: { name?: unknown; page?: unknown }): Promise<ViolationQueryResult<ViolationDirectoryData>> {
  const filters = readViolationSearch(search);
  const requestedPage = parseRegistryPage(search.page);

  try {
    const supabase = await createSupabaseServerClient();
    const selectPage = (page: number) => {
      let query = supabase
        .from("violation_types")
        .select("id, name, description, fine_amount, is_active", { count: "exact" })
        .order("name", { ascending: true })
        .order("id", { ascending: true })
        .range((page - 1) * REGISTRY_PAGE_SIZE, page * REGISTRY_PAGE_SIZE - 1);

      if (filters.name) query = query.ilike("name", makeIlikePattern(filters.name));
      return query;
    };

    let page = requestedPage;
    let result = await selectPage(page);
    if (result.error || !result.data) return { state: "error", message: directoryError };

    const totalCount = result.count ?? 0;
    const pageCount = Math.ceil(totalCount / REGISTRY_PAGE_SIZE);
    page = clampRegistryPage(page, totalCount);
    if (page !== requestedPage) result = await selectPage(page);
    if (result.error || !result.data) return { state: "error", message: directoryError };

    return {
      state: "available",
      data: { items: result.data, filters, page, pageCount, totalCount },
    };
  } catch {
    return { state: "error", message: directoryError };
  }
}

export async function getViolationById(id: string): Promise<ViolationQueryResult<ViolationEditableRecord | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("violation_types")
      .select("id, name, description, fine_amount")
      .eq("id", id)
      .maybeSingle();

    if (error) return { state: "error", message: "Violation details could not be loaded. Please retry." };
    return { state: "available", data };
  } catch {
    return { state: "error", message: "Violation details could not be loaded. Please retry." };
  }
}
