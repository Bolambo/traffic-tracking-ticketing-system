import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/supabase/environment";
import { getCurrentProfile } from "@/modules/auth/queries/current-profile";
import { LoginForm } from "@/modules/auth/components/login-form";

type LoginPageProps = {
  searchParams: Promise<{ reason?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { reason } = await searchParams;
  let profileLookupFailed = false;

  if (isSupabaseConfigured()) {
    try {
      const profile = await getCurrentProfile();
      if (profile?.is_active) {
        redirect("/dashboard");
      }
    } catch {
      profileLookupFailed = true;
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blue-800">
          Traffic Tracking and Ticketing
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Sign in</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Accounts are created and managed by an administrator. Public registration is unavailable.
        </p>
        {reason === "inactive" ? (
          <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
            This account is inactive. Contact an administrator.
          </p>
        ) : null}
        {reason === "pending-activation" ? (
          <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
            Your password has been saved. An administrator must activate your account before you can sign in.
          </p>
        ) : null}
        {reason === "password-set" ? (
          <p className="mt-5 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900" role="status">
            Your password has been saved. Sign in with your new password.
          </p>
        ) : null}
        {reason === "invite-invalid" ? (
          <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
            This invitation link is invalid or expired. Contact an administrator for help.
          </p>
        ) : null}
        {!isSupabaseConfigured() ? (
          <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
            Supabase is not configured. Add the project values to the ignored local environment file to enable sign-in.
          </p>
        ) : null}
        {profileLookupFailed ? (
          <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
            The account service is unavailable. Check the project connection and try again.
          </p>
        ) : null}
        <LoginForm />
      </section>
    </main>
  );
}
