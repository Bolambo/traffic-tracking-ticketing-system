"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireActiveRole } from "@/modules/auth/services/authorization";
import { isViolationId, validateViolationInput } from "@/modules/violations/schemas/violation-input";
import { getViolationSaveError, getViolationStatusError } from "@/modules/violations/utils/violation-errors";

export type ViolationActionState = {
  error?: string;
  success?: string;
};

function readText(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" ? value : null;
}

function revalidateViolationPages(violationId?: string) {
  revalidatePath("/violations");
  if (violationId) revalidatePath(`/violations/${violationId}/edit`);
}

export async function createViolationAction(
  _previousState: ViolationActionState,
  formData: FormData,
): Promise<ViolationActionState> {
  await requireActiveRole("administrator");

  const validation = validateViolationInput({
    name: readText(formData, "name"),
    description: readText(formData, "description"),
    fineAmount: readText(formData, "fineAmount"),
  });
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("violation_types").insert({
      name: validation.data.name,
      description: validation.data.description,
      fine_amount: validation.data.fineAmount,
    });

    if (error) return { error: getViolationSaveError(error.code) };
  } catch {
    return { error: "Violation management is unavailable. Check the database connection and retry." };
  }

  revalidateViolationPages();
  return { success: "Violation category created." };
}

export async function updateViolationAction(
  _previousState: ViolationActionState,
  formData: FormData,
): Promise<ViolationActionState> {
  await requireActiveRole("administrator");
  const violationId = readText(formData, "violationId");
  if (!isViolationId(violationId)) return { error: "The selected violation identifier is invalid." };

  const validation = validateViolationInput({
    name: readText(formData, "name"),
    description: readText(formData, "description"),
    fineAmount: readText(formData, "fineAmount"),
  });
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("violation_types")
      .update({
        name: validation.data.name,
        description: validation.data.description,
        fine_amount: validation.data.fineAmount,
      })
      .eq("id", violationId)
      .select("id")
      .maybeSingle();

    if (error) return { error: getViolationSaveError(error.code) };
    if (!data) return { error: "That violation category could not be found or is no longer available." };
  } catch {
    return { error: "Violation management is unavailable. Check the database connection and retry." };
  }

  revalidateViolationPages(violationId);
  return { success: "Violation category updated." };
}

export async function setViolationActiveAction(
  _previousState: ViolationActionState,
  formData: FormData,
): Promise<ViolationActionState> {
  await requireActiveRole("administrator");

  const violationId = readText(formData, "violationId");
  const activeValue = readText(formData, "isActive");
  if (!isViolationId(violationId) || (activeValue !== "true" && activeValue !== "false")) {
    return { error: "The violation status request is invalid." };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("violation_types")
      .update({ is_active: activeValue === "true" })
      .eq("id", violationId)
      .select("id")
      .maybeSingle();

    if (error) return { error: getViolationStatusError(error.code) };
    if (!data) return { error: "That violation category could not be found or is no longer available." };
  } catch {
    return { error: "Violation status could not be changed because the database is unavailable." };
  }

  revalidateViolationPages(violationId);
  return { success: activeValue === "true" ? "Violation category activated." : "Violation category deactivated." };
}
