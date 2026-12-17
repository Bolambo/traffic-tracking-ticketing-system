"use client";

import { useActionState } from "react";

import { cancelTicketAction, type TicketActionState } from "../actions/tickets";

const initialState: TicketActionState = {};

export function TicketCancelForm({ ticketId }: { ticketId: string }) {
  const [state, formAction, pending] = useActionState(cancelTicketAction, initialState);

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-2xl border border-red-200 bg-red-50 p-5"
      onSubmit={(event) => {
        if (!window.confirm("Cancel this ticket? The ticket and its audit record will be retained.")) event.preventDefault();
      }}
    >
      <input name="ticketId" type="hidden" value={ticketId} />
      <div><h2 className="font-semibold text-red-950">Cancel ticket</h2><p className="mt-1 text-sm leading-6 text-red-900">Cancellation is permanent, requires a reason and creates an audit event.</p></div>
      <label className="block text-sm font-medium text-red-950" htmlFor="ticket-cancellation-reason">
        Cancellation reason
        <textarea className="mt-2 min-h-24 w-full rounded-xl border border-red-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-red-700 focus:ring-2 focus:ring-red-100" id="ticket-cancellation-reason" maxLength={2000} minLength={1} name="reason" required />
      </label>
      {state.error ? <p className="text-sm font-medium text-red-900" role="alert">{state.error}</p> : null}
      {state.success ? <p className="text-sm font-medium text-emerald-900" role="status">{state.success}</p> : null}
      <button className="rounded-xl bg-red-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-900 disabled:opacity-60" disabled={pending} type="submit">{pending ? "Cancelling…" : "Confirm cancellation"}</button>
    </form>
  );
}
