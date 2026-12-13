"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireActiveRole } from "@/modules/auth/services/authorization";
import { validateTrafficReportInput } from "../schemas/traffic-report-input";

export type TrafficReportActionState = {
  error?: string;
  success?: string;
};

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function submitTrafficReportAction(
  _previousState: TrafficReportActionState,
  formData: FormData,
): Promise<TrafficReportActionState> {
  await requireActiveRole("traffic_officer");

  const validation = validateTrafficReportInput({
    roadId: readText(formData, "roadId"),
    condition: readText(formData, "condition"),
    description: readText(formData, "description"),
  });

  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("submit_traffic_report", {
      p_road_id: validation.data.roadId,
      p_condition: validation.data.condition,
      p_description: validation.data.description,
    });

    if (error) {
      return {
        error: error.code === "23503"
          ? "That road is inactive or unavailable. Refresh and choose an active road."
          : "The observation could not be submitted. Confirm that you still have an active Traffic Officer account.",
      };
    }
  } catch {
    return { error: "Traffic reporting is unavailable. Check the Phase 4 database migrations." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/reports/new");
  revalidatePath("/roads");
  return { success: "Observation submitted. The dashboard now reflects the latest report for this road." };
}
