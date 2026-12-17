"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireTicketCancellationAccess, requireTicketIssueAccess } from "../services/ticket-authorization";
import { isTicketId, validateTicketIssueInput } from "../schemas/ticket-input";

export type TicketActionState = { error?: string; success?: string; ticketId?: string };

function readText(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" ? value : null;
}

function revalidateTicketViews(ticketId?: string) {
  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  revalidatePath("/vehicles");
  revalidatePath("/offenders");
  if (ticketId) revalidatePath(`/tickets/${ticketId}`);
}

function getTicketRpcError(code: string | undefined): string {
  if (code === "42501") return "Your active account is not authorized to issue or change this ticket.";
  if (code === "22023") return "Check the selected records and ticket details, then retry.";
  if (code === "23503") return "A selected record is no longer available. Refresh the options and try again.";
  return "The ticket could not be saved. Confirm your ticket access and retry.";
}

export async function issueTicketAction(_previous: TicketActionState, formData: FormData): Promise<TicketActionState> {
  await requireTicketIssueAccess();
  const validation = validateTicketIssueInput({
    offenderId: readText(formData, "offenderId"),
    vehicleId: readText(formData, "vehicleId"),
    violationTypeId: readText(formData, "violationTypeId"),
    roadId: readText(formData, "roadId"),
    occurredAt: readText(formData, "occurredAt"),
    description: readText(formData, "description"),
  });
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("issue_traffic_ticket", {
      p_offender_id: validation.data.offenderId,
      p_vehicle_id: validation.data.vehicleId,
      p_violation_type_id: validation.data.violationTypeId,
      p_road_id: validation.data.roadId,
      p_occurred_at: validation.data.occurredAt,
      p_description: validation.data.description,
    });
    if (error) return { error: getTicketRpcError(error.code) };
    if (!data || !isTicketId(data)) return { error: "Ticket issuance returned an invalid record. Contact an Administrator before retrying." };

    revalidateTicketViews(data);
    return { success: "Ticket issued and saved.", ticketId: data };
  } catch {
    return { error: "Ticket issuance is unavailable. Check the database connection and retry." };
  }
}

export async function cancelTicketAction(_previous: TicketActionState, formData: FormData): Promise<TicketActionState> {
  await requireTicketCancellationAccess();
  const ticketId = readText(formData, "ticketId");
  const reason = (readText(formData, "reason") ?? "").trim();
  if (!isTicketId(ticketId)) return { error: "The selected ticket identifier is invalid." };
  if (!reason || reason.length > 2000) return { error: "Enter a cancellation reason between 1 and 2,000 characters." };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("cancel_traffic_ticket", { p_ticket_id: ticketId, p_reason: reason });
    if (error) return { error: getTicketRpcError(error.code) };
  } catch {
    return { error: "Ticket cancellation is unavailable. Check the database connection and retry." };
  }

  revalidateTicketViews(ticketId);
  return { success: "Ticket cancelled. Its record and audit history have been preserved." };
}
