"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  requireVehicleOffenderRecordUpdate,
  requireVehicleOffenderRegistryAccess,
} from "@/modules/auth/services/registry-authorization";
import { validateVehicleInput } from "../schemas/vehicle-input";

export type VehicleActionState = { error?: string; success?: string; recordId?: string };

function textValue(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function revalidateRegistry(vehicleId?: string, offenderId?: string | null) {
  revalidatePath("/vehicles");
  revalidatePath("/offenders");
  if (vehicleId) revalidatePath(`/vehicles/${vehicleId}`);
  if (offenderId) revalidatePath(`/offenders/${offenderId}`);
  revalidatePath("/dashboard");
}

function duplicateRegistrationMessage() {
  return "That registration number is already recorded. Search the directory or enter a different registration.";
}

export async function createVehicleAction(
  _previousState: VehicleActionState,
  formData: FormData,
): Promise<VehicleActionState> {
  await requireVehicleOffenderRegistryAccess("create");
  const validation = validateVehicleInput({
    registrationNumber: textValue(formData, "registrationNumber"),
    vehicleType: textValue(formData, "vehicleType"),
    make: textValue(formData, "make"),
    model: textValue(formData, "model"),
    colour: textValue(formData, "colour"),
    offenderId: textValue(formData, "offenderId"),
    notes: textValue(formData, "notes"),
  });
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data: existing, error: searchError } = await supabase
      .from("vehicles")
      .select("id")
      .eq("registration_number", validation.data.registrationNumber)
      .maybeSingle();
    if (searchError) return { error: "Vehicle registration could not be checked. Please retry." };
    if (existing) return { error: duplicateRegistrationMessage() };

    const { data, error } = await supabase
      .from("vehicles")
      .insert({
        registration_number: validation.data.registrationNumber,
        vehicle_type: validation.data.vehicleType,
        make: validation.data.make,
        model: validation.data.model,
        colour: validation.data.colour,
        offender_id: validation.data.offenderId,
        notes: validation.data.notes,
      })
      .select("id")
      .single();

    if (error || !data) {
      return { error: error?.code === "23505" ? duplicateRegistrationMessage() : "Vehicle could not be saved. Check the details and try again." };
    }
    revalidateRegistry(data.id, validation.data.offenderId);
    return { success: "Vehicle registered successfully.", recordId: data.id };
  } catch {
    return { error: "Vehicle registration is unavailable. Check your connection and try again." };
  }
}

export async function updateVehicleAction(
  _previousState: VehicleActionState,
  formData: FormData,
): Promise<VehicleActionState> {
  const vehicleId = textValue(formData, "vehicleId");
  await requireVehicleOffenderRecordUpdate("vehicles", vehicleId);
  const validation = validateVehicleInput({
    registrationNumber: textValue(formData, "registrationNumber"),
    vehicleType: textValue(formData, "vehicleType"),
    make: textValue(formData, "make"),
    model: textValue(formData, "model"),
    colour: textValue(formData, "colour"),
    offenderId: textValue(formData, "offenderId"),
    notes: textValue(formData, "notes"),
  });
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data: existing, error: searchError } = await supabase
      .from("vehicles")
      .select("id")
      .eq("registration_number", validation.data.registrationNumber)
      .neq("id", vehicleId)
      .maybeSingle();
    if (searchError) return { error: "Vehicle registration could not be checked. Please retry." };
    if (existing) return { error: duplicateRegistrationMessage() };

    const { data, error } = await supabase
      .from("vehicles")
      .update({
        registration_number: validation.data.registrationNumber,
        vehicle_type: validation.data.vehicleType,
        make: validation.data.make,
        model: validation.data.model,
        colour: validation.data.colour,
        offender_id: validation.data.offenderId,
        notes: validation.data.notes,
      })
      .eq("id", vehicleId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      return { error: error?.code === "23505" ? duplicateRegistrationMessage() : "Vehicle could not be updated. Check your access and try again." };
    }
    revalidateRegistry(vehicleId, validation.data.offenderId);
    return { success: "Vehicle details updated.", recordId: vehicleId };
  } catch {
    return { error: "Vehicle update is unavailable. Check your connection and try again." };
  }
}
