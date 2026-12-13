"use client";

import { useActionState } from "react";

import { resolveIncidentAction, type IncidentActionState } from "../actions/incidents";

const initialState: IncidentActionState = {};

export function IncidentResolutionForm({ incidentId }: { incidentId: string }) {
  const [state, formAction, pending] = useActionState(resolveIncidentAction, initialState);

  return (
    <form action={formAction} className="space-y-4 border-t border-slate-200 pt-5">
      <h2 className="font-semibold text-slate-950">Resolve incident</h2>
      <input name="incidentId" type="hidden" value={incidentId} />
      <label className="block text-sm font-medium text-slate-800" htmlFor="resolutionNotes">
        Resolution notes (optional)
        <textarea className="mt-2 min-h-24 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100" id="resolutionNotes" maxLength={2000} name="resolutionNotes" />
      </label>
      {state.error ? <p className="text-sm font-medium text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? <p className="text-sm font-medium text-emerald-800" role="status">{state.success}</p> : null}
      <button className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Resolving…" : "Mark resolved"}
      </button>
    </form>
  );
}
