import "server-only";

import { clampRegistryPage, parseRegistryPage } from "@/lib/registry-directory";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TicketDisplayRow, TicketStatus } from "@/types/database";
import { isTicketId, normalizeTicketSearch, parseTicketStatus } from "../schemas/ticket-input";

export type TicketQueryResult<T> =
  | { state: "available"; data: T }
  | { state: "error"; message: string };

export type TicketDirectoryData = {
  items: TicketDisplayRow[];
  filters: { search: string; status: TicketStatus | ""; vehicleId: string; offenderId: string };
  page: number;
  pageCount: number;
  totalCount: number;
};

const unavailableMessage = "Ticket records could not be loaded. Confirm the ticket migration is applied and retry.";

export async function getTicketDirectory(input: {
  search?: unknown;
  status?: unknown;
  vehicleId?: unknown;
  offenderId?: unknown;
  page?: unknown;
  pageSize?: number;
}): Promise<TicketQueryResult<TicketDirectoryData>> {
  const filters: TicketDirectoryData["filters"] = {
    search: normalizeTicketSearch(input.search),
    status: parseTicketStatus(input.status) ?? "",
    vehicleId: isTicketId(input.vehicleId) ? input.vehicleId : "",
    offenderId: isTicketId(input.offenderId) ? input.offenderId : "",
  };
  const pageSize = input.pageSize && input.pageSize >= 1 && input.pageSize <= 50 ? input.pageSize : 20;
  const requestedPage = parseRegistryPage(input.page);

  try {
    const supabase = await createSupabaseServerClient();
    const queryPage = (page: number) => supabase.rpc("search_traffic_tickets", {
      p_search: filters.search || null,
      p_status: filters.status || null,
      p_vehicle_id: filters.vehicleId || null,
      p_offender_id: filters.offenderId || null,
      p_page: page,
      p_page_size: pageSize,
    });

    const first = await queryPage(1);
    if (first.error || !first.data) return { state: "error", message: unavailableMessage };
    const totalCount = first.data[0]?.total_count ?? 0;
    const pageCount = Math.ceil(totalCount / pageSize);
    const page = clampRegistryPage(requestedPage, totalCount);
    const result = page === 1 ? first : await queryPage(page);
    if (result.error || !result.data) return { state: "error", message: unavailableMessage };

    return { state: "available", data: { items: result.data, filters, page, pageCount, totalCount } };
  } catch {
    return { state: "error", message: unavailableMessage };
  }
}

export async function getTicketById(id: string): Promise<TicketQueryResult<TicketDisplayRow | null>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("search_traffic_tickets", {
      p_ticket_id: id,
      p_page: 1,
      p_page_size: 1,
    });
    if (error || !data) return { state: "error", message: unavailableMessage };
    return { state: "available", data: data[0] ?? null };
  } catch {
    return { state: "error", message: unavailableMessage };
  }
}

export type TicketDashboardData = {
  total: number;
  paid: number;
  unpaid: number;
  recent: TicketQueryResult<TicketDisplayRow[]>;
};

export async function getTicketDashboardData(): Promise<TicketQueryResult<TicketDashboardData>> {
  try {
    const supabase = await createSupabaseServerClient();
    const [total, paid, unpaid, recent] = await Promise.all([
      supabase.from("tickets").select("id", { count: "exact", head: true }),
      supabase.from("tickets").select("id", { count: "exact", head: true }).eq("status", "paid"),
      supabase.from("tickets").select("id", { count: "exact", head: true }).eq("status", "unpaid"),
      getTicketDirectory({ page: "1", pageSize: 5 }),
    ]);
    if (total.error || paid.error || unpaid.error) {
      return { state: "error", message: unavailableMessage };
    }
    return {
      state: "available",
      data: {
        total: total.count ?? 0,
        paid: paid.count ?? 0,
        unpaid: unpaid.count ?? 0,
        recent: recent.state === "available"
          ? { state: "available", data: recent.data.items }
          : { state: "error", message: recent.message },
      },
    };
  } catch {
    return { state: "error", message: unavailableMessage };
  }
}
