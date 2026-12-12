"use server";

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionState } from "../types/auth";

export async function establishInvitationSessionAction(
  accessToken: string,
  refreshToken: string,
): Promise<ActionState> {
  if (
    typeof accessToken !== "string" ||
    typeof refreshToken !== "string" ||
    !accessToken ||
    accessToken.length > 8192 ||
    !refreshToken ||
    refreshToken.length > 4096
  ) {
    return { error: "This invitation link is invalid or expired." };
  }

  let supabase;

  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { error: "Invitation verification is temporarily unavailable." };
  }

  let sessionResult;

  try {
    sessionResult = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
  } catch {
    return { error: "This invitation link is invalid or expired." };
  }

  const { data, error } = sessionResult;

  if (error || !data.session || !data.user) {
    return { error: "This invitation link is invalid or expired." };
  }

  if (!data.user.invited_at) {
    try {
      await supabase.auth.signOut();
    } catch {
      // A rejected token is never returned to the browser or included in an error message.
    }

    return { error: "This invitation link is invalid or expired." };
  }

  let profile;

  try {
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      try {
        await supabase.auth.signOut();
      } catch {
        // The user has no verified invitation profile and cannot enter protected routes.
      }

      return { error: "The invited account profile could not be verified." };
    }

    profile = profileData;
  } catch {
    try {
      await supabase.auth.signOut();
    } catch {
      // Do not expose session credentials or infrastructure errors to the browser.
    }

    return { error: "The invited account profile could not be verified." };
  }

  if (!profile) {
    try {
      await supabase.auth.signOut();
    } catch {
      // The user has no profile and cannot enter protected routes.
    }

    return { error: "The invited account profile could not be verified." };
  }

  return { success: "Invitation verified." };
}

export async function setInvitationPasswordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const password = formData.get("password");
  const confirmation = formData.get("confirmPassword");

  if (typeof password !== "string" || typeof confirmation !== "string" || !password) {
    return { error: "Enter and confirm your password." };
  }

  if (password !== confirmation) {
    return { error: "The passwords do not match." };
  }

  let supabase;

  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { error: "Password setup is temporarily unavailable. Try again shortly." };
  }

  let user;
  try {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      return { error: "The invitation session could not be verified. Contact an administrator." };
    }

    user = data.user;
  } catch {
    return { error: "The invitation session could not be verified. Contact an administrator." };
  }

  if (!user?.invited_at) {
    return { error: "This invitation session is invalid or expired. Contact an administrator." };
  }

  let profile;

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      return { error: "Your account profile could not be verified. Contact an administrator." };
    }

    profile = data;
  } catch {
    return { error: "Your account profile could not be verified. Contact an administrator." };
  }

  if (!profile) {
    return { error: "This invitation session is invalid or expired. Contact an administrator." };
  }

  let updateError;

  try {
    ({ error: updateError } = await supabase.auth.updateUser({ password }));
  } catch {
    return { error: "The password could not be saved. Check the password requirements and try again." };
  }

  if (updateError) {
    return { error: "The password could not be saved. Check the password requirements and try again." };
  }

  let signOutError;

  try {
    ({ error: signOutError } = await supabase.auth.signOut());
  } catch {
    return {
      error: "The password was saved, but this session could not be cleared. Your account remains subject to administrator activation.",
    };
  }

  if (signOutError) {
    return {
      error: "The password was saved, but this session could not be cleared. Your account remains subject to administrator activation.",
    };
  }

  redirect(profile.is_active ? "/login?reason=password-set" : "/login?reason=pending-activation");
}
