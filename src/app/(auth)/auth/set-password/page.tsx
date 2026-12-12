import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/supabase/environment";
import { PasswordSetupForm } from "@/modules/auth/components/password-setup-form";
import { getCurrentProfile } from "@/modules/auth/queries/current-profile";

export default async function SetPasswordPage() {
  if (!isSupabaseConfigured()) {
    redirect("/login?reason=invite-invalid");
  }

  let profile;

  try {
    profile = await getCurrentProfile();
  } catch {
    redirect("/login?reason=invite-invalid");
  }

  if (!profile) {
    redirect("/login?reason=invite-invalid");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blue-800">
          Traffic Tracking and Ticketing
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Set your password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Choose a password for your account. If it is inactive, an administrator must activate it before you can sign in.
        </p>
        <PasswordSetupForm />
      </section>
    </main>
  );
}
