"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { VehicleRow } from "@/types/database";
import { createVehicleAction, updateVehicleAction, type VehicleActionState } from "../actions/vehicles";

type OffenderOption = { id: string; full_name: string };
const initialState: VehicleActionState = {};
const fieldClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100";

export function VehicleForm({
  vehicle,
  offenders = [],
  associationError,
}: {
  vehicle?: VehicleRow;
  offenders?: readonly OffenderOption[];
  associationError?: string;
}) {
  const action = vehicle ? updateVehicleAction : createVehicleAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-6">
      {vehicle ? <input name="vehicleId" type="hidden" value={vehicle.id} /> : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-800">
          Registration number <span className="text-red-700">*</span>
          <input
            autoCapitalize="characters"
            autoComplete="off"
            className={fieldClass}
            defaultValue={vehicle?.registration_number ?? ""}
            maxLength={64}
            name="registrationNumber"
            placeholder="For example, ENU-482XY"
            required
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">Spaces are removed and letters are stored in uppercase. Punctuation is preserved.</span>
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Vehicle type <span className="text-red-700">*</span>
          <input className={fieldClass} defaultValue={vehicle?.vehicle_type ?? ""} maxLength={80} name="vehicleType" placeholder="Car, bus, motorcycle…" required />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Make <span className="font-normal text-slate-500">(optional)</span>
          <input className={fieldClass} defaultValue={vehicle?.make ?? ""} maxLength={80} name="make" />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Model <span className="font-normal text-slate-500">(optional)</span>
          <input className={fieldClass} defaultValue={vehicle?.model ?? ""} maxLength={80} name="model" />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Colour <span className="font-normal text-slate-500">(optional)</span>
          <input className={fieldClass} defaultValue={vehicle?.colour ?? ""} maxLength={60} name="colour" />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Associated offender <span className="font-normal text-slate-500">(optional)</span>
          {associationError ? (
            <>
              {vehicle?.offender_id ? <input name="offenderId" type="hidden" value={vehicle.offender_id} /> : null}
              <span className="mt-2 block rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">{associationError} Existing association will be preserved.</span>
            </>
          ) : (
            <select className={fieldClass} defaultValue={vehicle?.offender_id ?? ""} name="offenderId">
              <option value="">No associated offender</option>
              {offenders.map((offender) => (
                <option key={offender.id} value={offender.id}>
                  {offender.full_name} · ref {offender.id.slice(0, 8)}
                </option>
              ))}
            </select>
          )}
          <span className="mt-1 block text-xs font-normal text-slate-500">This registry link does not select an offender for any future ticket.</span>
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-800">
        Notes <span className="font-normal text-slate-500">(optional)</span>
        <textarea className={fieldClass} defaultValue={vehicle?.notes ?? ""} maxLength={2000} name="notes" rows={4} />
      </label>
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
        Only information needed to identify and manage the vehicle should be recorded. Registration uniqueness is enforced by the database.
      </div>
      {state.error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
          {state.success}{state.recordId ? <> <Link className="font-semibold underline" href={`/vehicles/${state.recordId}`}>Open vehicle record</Link></> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={pending} type="submit">
          {pending ? "Saving…" : vehicle ? "Save vehicle changes" : "Register vehicle"}
        </button>
        <Link className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" href={vehicle ? `/vehicles/${vehicle.id}` : "/vehicles"}>Cancel</Link>
      </div>
    </form>
  );
}
