import type { ProfileRow } from "@/types/database";

export type RegistryOperation = "read" | "create" | "update";
export type RegistryActor = Pick<ProfileRow, "id" | "role" | "is_active">;

export function canUseVehicleOffenderRegistry(
  actor: RegistryActor | null | undefined,
  operation: RegistryOperation,
  recordCreatedBy?: string | null,
): boolean {
  if (!actor?.is_active) return false;
  if (actor.role === "administrator") return true;
  if (actor.role !== "traffic_officer") return false;
  if (operation === "read" || operation === "create") return true;
  return Boolean(recordCreatedBy && recordCreatedBy === actor.id);
}
