"use client";

import { useActionState } from "react";

import { updateTrafficValidityAction, type TrafficSettingsActionState } from "../actions/traffic-settings";

const initialState: TrafficSettingsActionState = {};

export function TrafficValidityForm({ currentMinutes }: { currentMinutes: number }) {
  const [state, formAction, pending] = useActionState(updateTrafficValidityAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <label className="block max-w-sm text-sm font-medium text-slate-800" htmlFor="validityMinutes">
        Default report validity
        <div className="mt-2 flex items-center gap-3">
          <input
            aria-describedby="validity-help"
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            defaultValue={currentMinutes}
            id="validityMinutes"
            inputMode="numeric"
            max={1440}
            min={1}
            name="validityMinutes"
            required
            step={1}
            type="number"
          />
          <span className="shrink-0 text-sm text-slate-600">minutes</span>
        </div>
      </label>
      <p className="max-w-2xl text-sm leading-6 text-slate-600" id="validity-help">
        New traffic reports will use this value. Existing observations keep their original validity and expiry.
        Choose a whole number from 1 to 1,440 minutes.
      </p>
      {state.error ? <p className="text-sm font-medium text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? <p className="text-sm font-medium text-emerald-800" role="status">{state.success}</p> : null}
      <button
        className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Saving…" : "Save validity"}
      </button>
    </form>
  );
}
