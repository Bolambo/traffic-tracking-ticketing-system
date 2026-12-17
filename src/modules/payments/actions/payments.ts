"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isPaymentId, validatePaymentInput } from "../schemas/payment-input";
import { requirePaymentRecordAccess } from "../services/payment-authorization";

export type PaymentActionState = { error?: string; success?: string; paymentId?: string };

function readText(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" ? value : null;
}

function safeError(code: string | undefined): string {
  if (code === "42501") return "Your active account is not authorized to record this payment.";
  if (code === "22023") return "The payment amount or information does not match the ticket. Review it and retry.";
  if (code === "23503") return "The selected ticket is no longer available.";
  if (code === "55000") return "This ticket is cancelled or has already been paid.";
  return "The payment could not be recorded. Confirm the Phase 8 migration and retry.";
}

export async function recordTicketPaymentAction(
  _previous: PaymentActionState,
  formData: FormData,
): Promise<PaymentActionState> {
  await requirePaymentRecordAccess();
  const validation = validatePaymentInput({
    ticketId: readText(formData, "ticketId"),
    amount: readText(formData, "amount"),
    method: readText(formData, "method"),
    transactionReference: readText(formData, "transactionReference"),
  });
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("record_ticket_payment", {
      p_ticket_id: validation.data.ticketId,
      p_amount: validation.data.amount,
      p_method: validation.data.method,
      p_transaction_reference: validation.data.transactionReference,
    });
    if (error) return { error: safeError(error.code) };
    if (!data || !isPaymentId(data)) return { error: "Payment recording returned an invalid receipt record. Contact an Administrator." };

    revalidatePath("/payments");
    revalidatePath("/dashboard");
    revalidatePath("/tickets");
    revalidatePath(`/tickets/${validation.data.ticketId}`);
    revalidatePath(`/payments/${data}`);
    return { success: "Full payment recorded. The ticket is now Paid and the receipt has been generated.", paymentId: data };
  } catch {
    return { error: "Payment recording is unavailable. Check the database connection and retry." };
  }
}
