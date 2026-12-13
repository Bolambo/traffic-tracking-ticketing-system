import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export type TrafficSettingsResult =
  | { state: "available"; defaultValidityMinutes: number }
  | { state: "error"; message: string };

export async function getTrafficSettings(): Promise<TrafficSettingsResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("traffic_settings")
      .select("default_validity_minutes")
      .eq("setting_id", 1)
      .single();

    if (error || !data) {
      return { state: "error", message: "Traffic validity settings could not be loaded." };
    }

    return { state: "available", defaultValidityMinutes: data.default_validity_minutes };
  } catch {
    return { state: "error", message: "Traffic validity settings could not be loaded." };
  }
}
