"use server";

import { requireVehicleOffenderRegistryAccess } from "@/modules/auth/services/registry-authorization";
import { getOffenderDirectory, type OffenderDirectoryData } from "../queries/offenders";

export type OffenderDirectoryActionState = { data: OffenderDirectoryData; error?: string };

export async function searchOffenderDirectoryAction(
  previousState: OffenderDirectoryActionState,
  formData: FormData,
): Promise<OffenderDirectoryActionState> {
  await requireVehicleOffenderRegistryAccess("read");
  const result = await getOffenderDirectory({
    name: formData.get("name"),
    phone: formData.get("phone"),
    licence: formData.get("licence"),
    page: formData.get("page"),
  });
  if (result.state === "error") return { data: previousState.data, error: result.message };
  return { data: result.data };
}
