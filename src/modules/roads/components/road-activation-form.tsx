"use client";

import { useActionState } from "react";

import { setRoadActiveAction, type RoadActionState } from "../actions/road-management";

const initialState: RoadActionState = {};

export function RoadActivationForm({ roadId, isActive }: { roadId: string; isActive: boolean }) {
  const [state, formAction, pending] = useActionState(setRoadActiveAction, initialState);
  const nextState = !isActive;

  return (
    <form action={formAction} className="space-y-2">
      <input name="roadId" type="hidden" value={roadId} />
      <input name="isActive" type="hidden" value={String(nextState)} />
      <button
        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Updating…" : nextState ? "Activate road" : "Deactivate road"}
      </button>
      {state.error ? <p className="text-xs text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? <p className="text-xs text-emerald-800" role="status">{state.success}</p> : null}
    </form>
  );
}
