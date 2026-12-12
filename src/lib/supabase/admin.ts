import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import {
  getSupabasePublicEnvironment,
  getSupabaseServiceRoleKey,
} from "./environment";

export function createSupabaseAdminClient() {
  const { url } = getSupabasePublicEnvironment();
  const serviceRoleKey = getSupabaseServiceRoleKey();

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}
