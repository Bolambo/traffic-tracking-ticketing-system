"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { OffenderDirectoryData } from "../queries/offenders";
import { searchOffenderDirectoryAction } from "../actions/offender-directory";

export function OffenderDirectory({ data }: { data: OffenderDirectoryData }) {
  const [state, formAction, pending] = useActionState(searchOffenderDirectoryAction, { data });
  const current = state.data;
  const searchFields = [
    { label: "Full name", name: "name", value: data.filters.name, placeholder: "Search by name" },
    { label: "Phone", name: "phone", value: data.filters.phone, placeholder: "Search by phone" },
    { label: "Driver’s licence", name: "licence", value: data.filters.licence, placeholder: "Search licence number" },
  ];

  return (
    <div className="space-y-5">
      <form action={formAction} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" role="search">
        <input name="page" type="hidden" value="1" />
        <div className="grid gap-3 sm:grid-cols-3">
          {searchFields.map((field) => (
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600" key={field.name}>
              {field.label}
              <input className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100" maxLength={120} name={field.name} placeholder={field.placeholder} defaultValue={field.value} />
            </label>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60" disabled={pending} type="submit">{pending ? "Searching…" : "Search offenders"}</button>
          <Link className="text-sm font-semibold text-teal-800 hover:underline" href="/offenders">Clear search</Link>
          <p aria-live="polite" className="text-sm text-slate-600 sm:ml-auto">{current.totalCount} {current.totalCount === 1 ? "offender" : "offenders"}</p>
        </div>
      </form>
      {state.error ? <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">{state.error}</p> : null}
      {current.items.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-xl font-semibold text-teal-800">O</div>
          <h2 className="mt-4 text-lg font-semibold text-slate-950">{state.error ? "Offender results unavailable" : current.totalCount || Object.values(current.filters).some(Boolean) ? "No matching offenders" : "No offender records yet"}</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{state.error ? "Search could not be completed. Please retry." : current.totalCount || Object.values(current.filters).some(Boolean) ? "Try a different name, phone number or licence number." : "Registered offender records will appear here for authorized registry staff."}</p>
        </section>
      ) : (
        <section aria-label="Offender directory" className="space-y-3">
          {current.items.map((offender) => (
            <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 sm:p-5" key={offender.id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-800">Offender record</p>
                  <h2 className="mt-1 text-lg font-semibold text-slate-950"><Link className="hover:text-teal-800" href={`/offenders/${offender.id}`}>{offender.full_name}</Link></h2>
                  <p className="mt-2 text-sm text-slate-600">Contact and licence details are available on the authorized record page.</p>
                </div>
                <Link className="inline-flex w-fit items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" href={`/offenders/${offender.id}`}>View record <span aria-hidden="true" className="ml-2">→</span></Link>
              </div>
            </article>
          ))}
        </section>
      )}
      {current.pageCount > 1 ? (
        <nav aria-label="Offender directory pages" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          {current.page > 1 ? <form action={formAction}><input name="name" type="hidden" value={current.filters.name} /><input name="phone" type="hidden" value={current.filters.phone} /><input name="licence" type="hidden" value={current.filters.licence} /><input name="page" type="hidden" value={String(current.page - 1)} /><button className="font-semibold text-teal-800 hover:underline" disabled={pending}>Previous</button></form> : <span />}
          <span className="text-slate-600">Page {current.page} of {current.pageCount}</span>
          {current.page < current.pageCount ? <form action={formAction}><input name="name" type="hidden" value={current.filters.name} /><input name="phone" type="hidden" value={current.filters.phone} /><input name="licence" type="hidden" value={current.filters.licence} /><input name="page" type="hidden" value={String(current.page + 1)} /><button className="font-semibold text-teal-800 hover:underline" disabled={pending}>Next</button></form> : <span />}
        </nav>
      ) : null}
    </div>
  );
}
