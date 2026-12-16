"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { ViolationEditableRecord } from "@/modules/violations/types/violation";
import {
  createViolationAction,
  updateViolationAction,
  type ViolationActionState,
} from "@/modules/violations/actions/violations";

const initialState: ViolationActionState = {};
const fieldClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100";

export function ViolationForm({ violation }: { violation?: ViolationEditableRecord }) {
  const action = violation ? updateViolationAction : createViolationAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {violation ? <input name="violationId" type="hidden" value={violation.id} /> : null}
      <label className="block text-sm font-medium text-slate-800" htmlFor="violation-name">
        Violation name <span aria-hidden="true" className="text-red-700">*</span>
        <input
          autoComplete="off"
          className={fieldClass}
          defaultValue={violation?.name ?? ""}
          id="violation-name"
          maxLength={120}
          minLength={1}
          name="name"
          required
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">Names are compared without regard to letter case.</span>
      </label>

      <label className="block text-sm font-medium text-slate-800" htmlFor="violation-description">
        Description <span className="font-normal text-slate-500">(optional)</span>
        <textarea
          className={fieldClass}
          defaultValue={violation?.description ?? ""}
          id="violation-description"
          maxLength={2000}
          name="description"
          rows={4}
        />
      </label>

      <label className="block max-w-md text-sm font-medium text-slate-800" htmlFor="violation-fine-amount">
        Fine amount (NGN) <span aria-hidden="true" className="text-red-700">*</span>
        <div className="mt-2 flex items-center gap-3">
          <span aria-hidden="true" className="font-semibold text-slate-600">NGN</span>
          <input
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            defaultValue={violation?.fine_amount ?? ""}
            id="violation-fine-amount"
            inputMode="decimal"
            max="9999999999.99"
            min="0"
            name="fineAmount"
            required
            step="0.01"
            type="number"
          />
        </div>
        <span className="mt-1 block text-xs font-normal text-slate-500">Use the amount authorized for this system. Enter a non-negative amount with at most two decimal places.</span>
      </label>

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
        This changes the current violation configuration only. Ticket issuance is not part of this increment; tickets created later must retain their own fine snapshot.
      </div>
      {state.error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">{state.success}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending ? "Saving…" : violation ? "Save changes" : "Create category"}
        </button>
        <Link className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" href="/violations">Cancel</Link>
      </div>
    </form>
  );
}
