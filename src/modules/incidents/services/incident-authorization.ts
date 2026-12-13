import "server-only";

import { redirect } from "next/navigation";

import { requireActiveProfile } from "@/modules/auth/services/authorization";
import { canAccessIncidents } from "../utils/incident-permissions";

export async function requireIncidentAccess() {
  const profile = await requireActiveProfile();
  if (!canAccessIncidents(profile)) redirect("/dashboard?reason=forbidden");
  return profile;
}
