"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAppUrl } from "@/lib/app-url";
import { getCurrentProfile } from "../queries/current-profile";
import type { ActionState, AppRole } from "../types/auth";
import { hasActiveRole } from "../utils/profile-access";

const allowedRoles: readonly AppRole[] = [
  "administrator",
  "traffic_officer",
  "finance_officer",
];

function getText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function isActiveAdministrator(): Promise<boolean> {
  const profile = await getCurrentProfile();
  return hasActiveRole(profile, "administrator");
}

export async function createManagedUserAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await isActiveAdministrator())) {
    return { error: "Only an active administrator can create accounts." };
  }

  const fullName = getText(formData, "fullName");
  const email = getText(formData, "email").toLowerCase();
  const phoneValue = getText(formData, "phone");
  const roleValue = getText(formData, "role");
  const isActive = getText(formData, "isActive") === "true";

  if (fullName.length < 2 || fullName.length > 120) {
    return { error: "Enter a name between 2 and 120 characters." };
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  if (phoneValue.length > 40) {
    return { error: "Phone number must be 40 characters or fewer." };
  }

  if (!allowedRoles.includes(roleValue as AppRole)) {
    return { error: "Choose one of the approved account roles." };
  }

  let admin;
  let redirectTo: string;

  try {
    redirectTo = getAppUrl("/auth/callback");
  } catch {
    return { error: "The application invitation callback URL is not configured." };
  }

  try {
    admin = createSupabaseAdminClient();
  } catch {
    return { error: "Server-side account administration is not configured." };
  }

  let data;
  let error;

  try {
    ({ data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      redirectTo,
    }));
  } catch {
    return { error: "The invitation service is temporarily unavailable." };
  }

  if (error || !data.user) {
    return { error: "The invitation could not be created. Check the address and Auth configuration." };
  }

  let profileUpdate;

  try {
    profileUpdate = await admin
      .from("profiles")
      .update({
        full_name: fullName,
        email,
        phone: phoneValue || null,
        role: roleValue as AppRole,
        is_active: isActive,
      })
      .eq("id", data.user.id)
      .select("id")
      .maybeSingle();
  } catch {
    profileUpdate = { data: null, error: new Error("Profile update failed") };
  }

  if (profileUpdate.error || profileUpdate.data?.id !== data.user.id) {
    revalidatePath("/users");
    return {
      error: "The invitation was sent, but profile setup failed. The account remains inactive and requires administrator attention before access is granted.",
    };
  }

  revalidatePath("/users");
  return { success: `Invitation sent to ${email}.` };
}

export async function updateManagedUserAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const administrator = await getCurrentProfile();

  if (!hasActiveRole(administrator, "administrator")) {
    return { error: "Only an active administrator can update accounts." };
  }

  const userId = getText(formData, "userId");
  const roleValue = getText(formData, "role");
  const activeValue = getText(formData, "isActive");

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return { error: "The selected account identifier is invalid." };
  }

  if (userId === administrator.id) {
    return { error: "Your own role or activation status cannot be changed here." };
  }

  if (!allowedRoles.includes(roleValue as AppRole) || !["true", "false"].includes(activeValue)) {
    return { error: "Choose an approved role and activation state." };
  }

  let admin;

  try {
    admin = createSupabaseAdminClient();
  } catch {
    return { error: "Server-side account administration is not configured." };
  }

  let data;
  let error;

  try {
    ({ data, error } = await admin
      .from("profiles")
      .update({ role: roleValue as AppRole, is_active: activeValue === "true" })
      .eq("id", userId)
      .select("id")
      .maybeSingle());
  } catch {
    return { error: "The account service is temporarily unavailable." };
  }

  if (error || !data) {
    return {
      error: "The account could not be updated. The last active administrator cannot be deactivated or demoted.",
    };
  }

  revalidatePath("/users");
  return { success: "Account permissions were updated." };
}
