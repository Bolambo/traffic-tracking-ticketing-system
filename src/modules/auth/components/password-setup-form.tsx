"use client";

import { useActionState } from "react";

import { setInvitationPasswordAction } from "../actions/password-setup";
import type { ActionState } from "../types/auth";

const initialState: ActionState = {};

export function PasswordSetupForm() {
  const [state, action, pending] = useActionState(setInvitationPasswordAction, initialState);

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block text-sm font-medium text-slate-700" htmlFor="password">
        Password
        <input
          autoComplete="new-password"
          className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          id="password"
          name="password"
          required
          type="password"
        />
      </label>
      <label className="block text-sm font-medium text-slate-700" htmlFor="confirmPassword">
        Confirm password
        <input
          autoComplete="new-password"
          className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          id="confirmPassword"
          name="confirmPassword"
          required
          type="password"
        />
      </label>
      {state.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <button
        className="w-full rounded-lg bg-blue-950 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-wait disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Saving password…" : "Set password"}
      </button>
    </form>
  );
}
