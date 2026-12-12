"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { establishInvitationSessionAction } from "@/modules/auth/actions/password-setup";
import { getInvitationSessionTokens } from "@/modules/auth/utils/invitation-fragment";

export default function InvitationCallbackPage() {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) {
      return;
    }

    started.current = true;
    const tokens = getInvitationSessionTokens(window.location.hash);
    window.history.replaceState(window.history.state, "", window.location.pathname);

    if (!tokens) {
      router.replace("/login?reason=invite-invalid");
      return;
    }

    void establishInvitationSessionAction(tokens.accessToken, tokens.refreshToken)
      .then(({ error }) => {
        router.replace(error ? "/login?reason=invite-invalid" : "/auth/set-password");
        router.refresh();
      })
      .catch(() => {
        router.replace("/login?reason=invite-invalid");
        router.refresh();
      });
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blue-800">
          Traffic Tracking and Ticketing
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Checking invitation</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600" role="status">
          Verifying your invitation. This may take a moment.
        </p>
      </section>
    </main>
  );
}
