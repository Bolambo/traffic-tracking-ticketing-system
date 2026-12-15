import "server-only";

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireActiveProfile } from "./authorization";
import { canUseVehicleOffenderRegistry } from "../utils/registry-access";

export async function requireVehicleOffenderRegistryAccess(operation: "read" | "create") {
  const profile = await requireActiveProfile();
  if (!canUseVehicleOffenderRegistry(profile, operation)) {
    redirect("/dashboard?reason=forbidden");
  }
  return profile;
}

export async function requireVehicleOffenderRecordUpdate(
  table: "vehicles" | "offenders",
  recordId: string,
) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(recordId)) {
    redirect("/dashboard?reason=forbidden");
  }

  const profile = await requireActiveProfile();
  if (profile.role === "administrator") return profile;
  if (profile.role !== "traffic_officer") redirect("/dashboard?reason=forbidden");

  try {
    const supabase = await createSupabaseServerClient();
    const recordQuery = table === "vehicles"
      ? supabase.from("vehicles").select("created_by").eq("id", recordId).maybeSingle()
      : supabase.from("offenders").select("created_by").eq("id", recordId).maybeSingle();
    const { data, error } = await recordQuery;

    if (!error && data && canUseVehicleOffenderRegistry(profile, "update", data.created_by)) return profile;
  } catch {
    redirect("/dashboard?reason=forbidden");
  }

  redirect("/dashboard?reason=forbidden");
}
