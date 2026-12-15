"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { OffenderRow } from "@/types/database";
import { createOffenderAction, updateOffenderAction, type OffenderActionState } from "../actions/offenders";

const initialState: OffenderActionState = {};
const fieldClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100";

export function OffenderForm({ offender }: { offender?: OffenderRow }) {
  const action = offender ? updateOffenderAction : createOffenderAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-6">
      {offender ? <input name="offenderId" type="hidden" value={offender.id} /> : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-800 sm:col-span-2">
          Full name <span className="text-red-700">*</span>
          <input autoComplete="name" className={fieldClass} defaultValue={offender?.full_name ?? ""} maxLength={120} name="fullName" required />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Phone <span className="font-normal text-slate-500">(optional)</span>
          <input autoComplete="tel" className={fieldClass} defaultValue={offender?.phone ?? ""} maxLength={40} name="phone" type="tel" />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Driver’s licence number <span className="font-normal text-slate-500">(optional)</span>
          <input autoComplete="off" className={fieldClass} defaultValue={offender?.driver_license_number ?? ""} maxLength={80} name="driverLicenseNumber" />
        </label>
        <label className="block text-sm font-medium text-slate-800 sm:col-span-2">
          Address <span className="font-normal text-slate-500">(optional)</span>
          <textarea autoComplete="street-address" className={fieldClass} defaultValue={offender?.address ?? ""} maxLength={1000} name="address" rows={3} />
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-800">
        Necessary notes <span className="font-normal text-slate-500">(optional)</span>
        <textarea className={fieldClass} defaultValue={offender?.notes ?? ""} maxLength={2000} name="notes" rows={4} />
      </label>
      <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">Record only details needed for vehicle and ticketing operations. Avoid adding unrelated personal information.</p>
      {state.error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
          {state.success}{state.recordId ? <> <Link className="font-semibold underline" href={`/offenders/${state.recordId}`}>Open offender record</Link></> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={pending} type="submit">
          {pending ? "Saving…" : offender ? "Save offender changes" : "Register offender"}
        </button>
        <Link className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" href={offender ? `/offenders/${offender.id}` : "/offenders"}>Cancel</Link>
      </div>
    </form>
  );
}
