"use client";

import { useActionState } from "react";

import { setViolationActiveAction, type ViolationActionState } from "@/modules/violations/actions/violations";

const initialState: ViolationActionState = {};

export function ViolationActivationForm({
  violationId,
  name,
  isActive,
}: {
  violationId: string;
  name: string;
  isActive: boolean;
}) {
  const [state, formAction, pending] = useActionState(setViolationActiveAction, initialState);
  const nextIsActive = !isActive;
  const nextLabel = nextIsActive ? "activate" : "deactivate";

  return (
    <form
      action={formAction}
      className="space-y-2"
      onSubmit={(event) => {
        if (!window.confirm(`Confirm ${nextLabel} “${name}”?`)) event.preventDefault();
      }}
    >
      <input name="violationId" type="hidden" value={violationId} />
      <input name="isActive" type="hidden" value={String(nextIsActive)} />
      <button
        aria-label={`${nextIsActive ? "Activate" : "Deactivate"} ${name}`}
        className="inline-flex items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Updating status…" : nextIsActive ? "Activate" : "Deactivate"}
      </button>
      {state.error ? <p className="max-w-xs text-xs text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? <p className="max-w-xs text-xs text-emerald-800" role="status">{state.success}</p> : null}
    </form>
  );
}
