import "server-only";

import { redirect } from "next/navigation";

import { getCurrentProfile } from "../queries/current-profile";
import type { AppRole, Profile } from "../types/auth";
import { hasActiveProfile, hasActiveRole } from "../utils/profile-access";

export async function requireActiveProfile() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  if (!hasActiveProfile(profile)) {
    redirect("/login?reason=inactive");
  }

  return profile;
}

export async function requireActiveRole(role: AppRole): Promise<Profile> {
  const profile = await requireActiveProfile();

  if (!hasActiveRole(profile, role)) {
    redirect("/dashboard?reason=forbidden");
  }

  return profile;
}
