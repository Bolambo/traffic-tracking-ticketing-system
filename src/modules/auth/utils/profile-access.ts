import type { AppRole, Profile } from "../types/auth";

type ProfileStatus = Pick<Profile, "is_active">;
type ProfileAuthorization = Pick<Profile, "is_active" | "role">;

export function hasActiveProfile(
  profile: ProfileStatus | null | undefined,
): profile is ProfileStatus {
  return profile?.is_active === true;
}

export function hasActiveRole(
  profile: ProfileAuthorization | null | undefined,
  role: AppRole,
): profile is ProfileAuthorization {
  return hasActiveProfile(profile) && profile.role === role;
}
