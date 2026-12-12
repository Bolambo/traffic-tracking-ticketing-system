import "server-only";

import { SupabaseConfigurationError } from "@/lib/supabase/environment";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getCurrentProfile() {
  let supabase;

  try {
    supabase = await createSupabaseServerClient();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return null;
    }

    throw error;
  }
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || typeof userId !== "string") {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to retrieve the signed-in user's profile.");
  }

  return profile;
}
