"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { VehicleDirectoryData } from "../queries/vehicles";
import { searchVehicleDirectoryAction } from "../actions/vehicle-directory";

const initialPage = "1";

function VehicleDescription({
  registration,
  type,
  make,
  model,
  colour,
}: {
  registration: string;
  type: string;
  make: string | null;
  model: string | null;
  colour: string | null;
}) {
  const description = [make, model].filter(Boolean).join(" ");
  return (
    <>
      <span className="font-semibold tracking-wide text-slate-950">{registration}</span>
      <span className="mt-1 block text-sm text-slate-700">{[description, type, colour].filter(Boolean).join(" · ")}</span>
    </>
  );
}

export function VehicleDirectory({ data }: { data: VehicleDirectoryData }) {
  const [state, formAction, pending] = useActionState(searchVehicleDirectoryAction, { data });
  const current = state.data;
  const filters = current.filters;
  const searchFields: Array<{ label: string; name: string; value: string; placeholder: string }> = [
    { label: "Registration", name: "registration", value: filters.registration, placeholder: "Search registration" },
    { label: "Vehicle type", name: "type", value: filters.type, placeholder: "Car, bus…" },
    { label: "Make", name: "make", value: filters.make, placeholder: "Search make" },
    { label: "Model", name: "model", value: filters.model, placeholder: "Search model" },
  ];

  return (
    <div className="space-y-5">
      <form action={formAction} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" role="search">
        <input name="page" type="hidden" value={initialPage} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {searchFields.map((field) => (
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600" key={field.name}>
              {field.label}
              <input className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100" maxLength={80} name={field.name} placeholder={field.placeholder} defaultValue={field.value} />
            </label>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60" disabled={pending} type="submit">{pending ? "Searching…" : "Search vehicles"}</button>
          <Link className="text-sm font-semibold text-teal-800 hover:underline" href="/vehicles">Clear search</Link>
          <p aria-live="polite" className="text-sm text-slate-600 sm:ml-auto">{current.totalCount} {current.totalCount === 1 ? "vehicle" : "vehicles"}</p>
        </div>
      </form>
      {state.error ? <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">{state.error}</p> : null}

      {current.items.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-xl font-semibold text-teal-800">V</div>
          <h2 className="mt-4 text-lg font-semibold text-slate-950">{current.totalCount ? "No matching vehicles" : "No vehicle records yet"}</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{filters.registration || filters.type || filters.make || filters.model ? "Try a different registration, type, make or model." : "Registered vehicles will appear here. Vehicle and offender records are kept together for authorized registry staff."}</p>
        </section>
      ) : (
        <section aria-label="Vehicle directory" className="space-y-3">
          {current.items.map((vehicle) => (
            <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 sm:p-5" key={vehicle.id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-800">Vehicle record</p>
                  <h2 className="mt-1 text-lg font-semibold text-slate-950"><Link className="hover:text-teal-800" href={`/vehicles/${vehicle.id}`}><VehicleDescription registration={vehicle.registration_number} type={vehicle.vehicle_type} make={vehicle.make} model={vehicle.model} colour={vehicle.colour} /></Link></h2>
                </div>
                <Link className="inline-flex w-fit items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" href={`/vehicles/${vehicle.id}`}>View record <span aria-hidden="true" className="ml-2">→</span></Link>
              </div>
              <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-600">
                {vehicle.offender_id ? (
                  <>Associated offender: <Link className="font-medium text-teal-800 hover:underline" href={`/offenders/${vehicle.offender_id}`}>{vehicle.offender_name}</Link></>
                ) : "No offender association"}
              </p>
            </article>
          ))}
        </section>
      )}

      {current.pageCount > 1 ? (
        <nav aria-label="Vehicle directory pages" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          {current.page > 1 ? <form action={formAction}><input name="registration" type="hidden" value={filters.registration} /><input name="type" type="hidden" value={filters.type} /><input name="make" type="hidden" value={filters.make} /><input name="model" type="hidden" value={filters.model} /><input name="page" type="hidden" value={String(current.page - 1)} /><button className="font-semibold text-teal-800 hover:underline" disabled={pending}>Previous</button></form> : <span />}
          <span className="text-slate-600">Page {current.page} of {current.pageCount}</span>
          {current.page < current.pageCount ? <form action={formAction}><input name="registration" type="hidden" value={filters.registration} /><input name="type" type="hidden" value={filters.type} /><input name="make" type="hidden" value={filters.make} /><input name="model" type="hidden" value={filters.model} /><input name="page" type="hidden" value={String(current.page + 1)} /><button className="font-semibold text-teal-800 hover:underline" disabled={pending}>Next</button></form> : <span />}
        </nav>
      ) : null}
    </div>
  );
}
