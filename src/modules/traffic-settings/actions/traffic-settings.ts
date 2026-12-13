"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireActiveRole } from "@/modules/auth/services/authorization";
import { validateTrafficValidity } from "../schemas/traffic-validity";

export type TrafficSettingsActionState = {
  error?: string;
  success?: string;
};

export async function updateTrafficValidityAction(
  _previousState: TrafficSettingsActionState,
  formData: FormData,
): Promise<TrafficSettingsActionState> {
  await requireActiveRole("administrator");

  const validation = validateTrafficValidity(formData.get("validityMinutes"));
  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("set_default_traffic_validity", {
      p_validity_minutes: validation.minutes,
    });

    if (error) {
      return { error: "The default validity could not be changed. Confirm your Administrator access and retry." };
    }
  } catch {
    return { error: "Traffic settings are unavailable. Retry after the connection is restored." };
  }

  revalidatePath("/settings/traffic");
  revalidatePath("/dashboard");
  revalidatePath("/roads");
  revalidatePath("/reports/new");
  return { success: "Default validity updated. Existing observations keep their saved validity." };
}
