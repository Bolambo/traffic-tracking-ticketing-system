"use server";

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionState } from "../types/auth";
import { hasActiveProfile } from "../utils/profile-access";

export async function loginAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");

  if (typeof emailValue !== "string" || typeof passwordValue !== "string") {
    return { error: "Enter your email address and password." };
  }

  const email = emailValue.trim().toLowerCase();
  const password = passwordValue;

  if (!email || !email.includes("@") || !password) {
    return { error: "Enter a valid email address and password." };
  }

  let supabase;

  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { error: "Authentication is not configured for this environment." };
  }

  let data;
  let error;

  try {
    ({ data, error } = await supabase.auth.signInWithPassword({ email, password }));
  } catch {
    return { error: "Sign-in is temporarily unavailable. Try again shortly." };
  }

  if (error || !data.user) {
    return { error: "The email address or password is incorrect." };
  }

  let profile;
  let profileError;

  try {
    ({ data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("is_active")
      .eq("id", data.user.id)
      .maybeSingle());
  } catch {
    await supabase.auth.signOut();
    return { error: "Your profile could not be verified. Try again shortly." };
  }

  if (profileError || !hasActiveProfile(profile)) {
    await supabase.auth.signOut();
    return {
      error: profileError
        ? "Your account profile could not be verified. Contact an administrator."
        : "This account is inactive. Contact an administrator.",
    };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
