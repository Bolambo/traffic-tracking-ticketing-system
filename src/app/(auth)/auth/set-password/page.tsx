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
    <main className="auth-layout">
      <section className="auth-card border border-slate-200 bg-white p-6 sm:p-9">
        <div className="auth-brand">
          <span aria-hidden="true" className="auth-brand-mark">TT</span>
          <div>
            <p className="auth-brand-name">Traffic Tracking and Ticket System</p>
            <p className="auth-brand-detail">Traffic administration · Enugu</p>
          </div>
        </div>
        <h1 className="auth-title text-2xl font-semibold tracking-tight text-slate-950">Set your password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Choose a password for your account. If it is inactive, an administrator must activate it before you can sign in.
        </p>
        <PasswordSetupForm />
      </section>
    </main>
  );
}
