"use server";

import { requireVehicleOffenderRegistryAccess } from "@/modules/auth/services/registry-authorization";
import { getVehicleDirectory, type VehicleDirectoryData } from "../queries/vehicles";

export type VehicleDirectoryActionState = { data: VehicleDirectoryData; error?: string };

export async function searchVehicleDirectoryAction(
  previousState: VehicleDirectoryActionState,
  formData: FormData,
): Promise<VehicleDirectoryActionState> {
  await requireVehicleOffenderRegistryAccess("read");
  const result = await getVehicleDirectory({
    registration: formData.get("registration"),
    type: formData.get("type"),
    make: formData.get("make"),
    model: formData.get("model"),
    page: formData.get("page"),
  });
  if (result.state === "error") return { data: previousState.data, error: result.message };
  return { data: result.data };
}
