"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  requireVehicleOffenderRecordUpdate,
  requireVehicleOffenderRegistryAccess,
} from "@/modules/auth/services/registry-authorization";
import { validateOffenderInput } from "../schemas/offender-input";

export type OffenderActionState = { error?: string; success?: string; recordId?: string };

function textValue(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function revalidateRegistry(offenderId?: string) {
  revalidatePath("/offenders");
  revalidatePath("/vehicles");
  if (offenderId) revalidatePath(`/offenders/${offenderId}`);
  revalidatePath("/dashboard");
}

export async function createOffenderAction(
  _previousState: OffenderActionState,
  formData: FormData,
): Promise<OffenderActionState> {
  await requireVehicleOffenderRegistryAccess("create");
  const validation = validateOffenderInput({
    fullName: textValue(formData, "fullName"),
    phone: textValue(formData, "phone"),
    address: textValue(formData, "address"),
    driverLicenseNumber: textValue(formData, "driverLicenseNumber"),
    notes: textValue(formData, "notes"),
  });
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("offenders")
      .insert({
        full_name: validation.data.fullName,
        phone: validation.data.phone,
        address: validation.data.address,
        driver_license_number: validation.data.driverLicenseNumber,
        notes: validation.data.notes,
      })
      .select("id")
      .single();
    if (error || !data) return { error: "Offender record could not be saved. Check the details and try again." };
    revalidateRegistry(data.id);
    return { success: "Offender registered successfully.", recordId: data.id };
  } catch {
    return { error: "Offender registration is unavailable. Check your connection and try again." };
  }
}

export async function updateOffenderAction(
  _previousState: OffenderActionState,
  formData: FormData,
): Promise<OffenderActionState> {
  const offenderId = textValue(formData, "offenderId");
  await requireVehicleOffenderRecordUpdate("offenders", offenderId);
  const validation = validateOffenderInput({
    fullName: textValue(formData, "fullName"),
    phone: textValue(formData, "phone"),
    address: textValue(formData, "address"),
    driverLicenseNumber: textValue(formData, "driverLicenseNumber"),
    notes: textValue(formData, "notes"),
  });
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("offenders")
      .update({
        full_name: validation.data.fullName,
        phone: validation.data.phone,
        address: validation.data.address,
        driver_license_number: validation.data.driverLicenseNumber,
        notes: validation.data.notes,
      })
      .eq("id", offenderId)
      .select("id")
      .maybeSingle();
    if (error || !data) return { error: "Offender record could not be updated. Check your access and try again." };
    revalidateRegistry(offenderId);
    return { success: "Offender details updated.", recordId: offenderId };
  } catch {
    return { error: "Offender update is unavailable. Check your connection and try again." };
  }
}
