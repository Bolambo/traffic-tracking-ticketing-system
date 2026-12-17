"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireTicketIssueAccess } from "../services/ticket-authorization";

export type TicketLookupKind = "vehicle" | "offender" | "violation" | "road";
export type TicketLookupOption = { id: string; label: string; detail: string; fineAmount?: number };
export type TicketLookupResult = { options: TicketLookupOption[]; error?: string };

function cleanQuery(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 120) : "";
}

export async function searchTicketOptionsAction(kind: TicketLookupKind, value: unknown): Promise<TicketLookupResult> {
  await requireTicketIssueAccess();
  if (!["vehicle", "offender", "violation", "road"].includes(kind)) {
    return { options: [], error: "The requested ticket lookup is invalid." };
  }

  const query = cleanQuery(value);
  try {
    const supabase = await createSupabaseServerClient();
    if (kind === "violation") {
      const { data, error } = await supabase.rpc("get_active_ticket_violations", { p_search: query || null });
      if (error || !data) return { options: [], error: "Active violation categories could not be loaded." };
      return { options: data.map((item) => ({
        id: item.id,
        label: item.name,
        detail: `Current fine: NGN ${Number(item.fine_amount).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        fineAmount: Number(item.fine_amount),
      })) };
    }

    const pattern = `%${query.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
    if (kind === "vehicle") {
      let request = supabase.from("vehicles").select("id, registration_number, vehicle_type, make, model").order("registration_number").limit(20);
      if (query) request = request.ilike("registration_number", pattern);
      const { data, error } = await request;
      if (error || !data) return { options: [], error: "Vehicle records could not be loaded." };
      return { options: data.map((vehicle) => ({
        id: vehicle.id,
        label: vehicle.registration_number,
        detail: [vehicle.make, vehicle.model, vehicle.vehicle_type].filter(Boolean).join(" · "),
      })) };
    }

    if (kind === "offender") {
      let request = supabase.from("offenders").select("id, full_name, driver_license_number").order("full_name").limit(20);
      if (query) request = request.ilike("full_name", pattern);
      const { data, error } = await request;
      if (error || !data) return { options: [], error: "Offender records could not be loaded." };
      return { options: data.map((offender) => ({
        id: offender.id,
        label: offender.full_name,
        detail: offender.driver_license_number ? `Driver's licence: ${offender.driver_license_number}` : "No driver's licence number recorded",
      })) };
    }

    let request = supabase.from("roads").select("id, road_code, name, area").eq("is_active", true).order("name").limit(20);
    if (query) request = request.ilike("road_code", pattern);
    const { data, error } = await request;
    if (error || !data) return { options: [], error: "Active roads could not be loaded." };
    return { options: data.map((road) => ({ id: road.id, label: `${road.road_code} · ${road.name}`, detail: road.area })) };
  } catch {
    return { options: [], error: "Ticket lookup is unavailable. Check the database connection and retry." };
  }
}
