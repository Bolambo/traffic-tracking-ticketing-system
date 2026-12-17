import "server-only";

import { clampRegistryPage, parseRegistryPage } from "@/lib/registry-directory";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PaymentDisplayRow, PaymentMethod, TicketDisplayRow } from "@/types/database";
import { normalizeTicketSearch } from "@/modules/tickets/schemas/ticket-input";
import { isPaymentId, parsePaymentMethod } from "../schemas/payment-input";

export type PaymentQueryResult<T> =
  | { state: "available"; data: T }
  | { state: "error"; message: string };

export type PaymentDirectoryData = {
  items: PaymentDisplayRow[];
  filters: { search: string; method: PaymentMethod | "" };
  page: number;
  pageCount: number;
  totalCount: number;
};

export type UnpaidTicketDirectoryData = {
  items: TicketDisplayRow[];
  search: string;
  page: number;
  pageCount: number;
  totalCount: number;
};

export type PaymentDashboardData = {
  collectedTotal: number;
  recent: PaymentDisplayRow[];
};

const unavailable = "Payment records could not be loaded. Confirm the Phase 8 migration is applied and retry.";

export async function getPaymentDirectory(input: {
  search?: unknown;
  method?: unknown;
  page?: unknown;
  pageSize?: number;
}): Promise<PaymentQueryResult<PaymentDirectoryData>> {
  const search = normalizeTicketSearch(input.search);
  const method = parsePaymentMethod(input.method) ?? "";
  const pageSize = input.pageSize && input.pageSize >= 1 && input.pageSize <= 50 ? input.pageSize : 20;
  const requestedPage = parseRegistryPage(input.page);
  try {
    const supabase = await createSupabaseServerClient();
    const query = (page: number) => supabase.rpc("search_ticket_payments", {
      p_search: search || null,
      p_method: method || null,
      p_page: page,
      p_page_size: pageSize,
    });
    const first = await query(1);
    if (first.error || !first.data) return { state: "error", message: unavailable };
    const totalCount = first.data[0]?.total_count ?? 0;
    const pageCount = Math.ceil(totalCount / pageSize);
    const page = clampRegistryPage(requestedPage, totalCount);
    const result = page === 1 ? first : await query(page);
    if (result.error || !result.data) return { state: "error", message: unavailable };
    return { state: "available", data: { items: result.data, filters: { search, method }, page, pageCount, totalCount } };
  } catch {
    return { state: "error", message: unavailable };
  }
}

export async function getPaymentById(id: string): Promise<PaymentQueryResult<PaymentDisplayRow | null>> {
  if (!isPaymentId(id)) return { state: "available", data: null };
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("search_ticket_payments", {
      p_payment_id: id,
      p_page: 1,
      p_page_size: 1,
    });
    if (error || !data) return { state: "error", message: unavailable };
    return { state: "available", data: data[0] ?? null };
  } catch {
    return { state: "error", message: unavailable };
  }
}

export async function getUnpaidTicketDirectory(input: {
  search?: unknown;
  page?: unknown;
  pageSize?: number;
}): Promise<PaymentQueryResult<UnpaidTicketDirectoryData>> {
  const search = normalizeTicketSearch(input.search);
  const pageSize = input.pageSize && input.pageSize >= 1 && input.pageSize <= 50 ? input.pageSize : 20;
  const requestedPage = parseRegistryPage(input.page);
  try {
    const supabase = await createSupabaseServerClient();
    const query = (page: number) => supabase.rpc("search_traffic_tickets", {
      p_search: search || null,
      p_status: "unpaid",
      p_page: page,
      p_page_size: pageSize,
    });
    const first = await query(1);
    if (first.error || !first.data) return { state: "error", message: unavailable };
    const totalCount = first.data[0]?.total_count ?? 0;
    const pageCount = Math.ceil(totalCount / pageSize);
    const page = clampRegistryPage(requestedPage, totalCount);
    const result = page === 1 ? first : await query(page);
    if (result.error || !result.data) return { state: "error", message: unavailable };
    return { state: "available", data: { items: result.data, search, page, pageCount, totalCount } };
  } catch {
    return { state: "error", message: unavailable };
  }
}

export async function getPaymentDashboardData(): Promise<PaymentQueryResult<PaymentDashboardData>> {
  try {
    const supabase = await createSupabaseServerClient();
    const [total, recent] = await Promise.all([
      supabase.rpc("get_payment_dashboard_total"),
      supabase.rpc("search_ticket_payments", { p_page: 1, p_page_size: 5 }),
    ]);
    if (total.error || total.data === null || recent.error || !recent.data) {
      return { state: "error", message: unavailable };
    }
    return { state: "available", data: { collectedTotal: total.data, recent: recent.data } };
  } catch {
    return { state: "error", message: unavailable };
  }
}
