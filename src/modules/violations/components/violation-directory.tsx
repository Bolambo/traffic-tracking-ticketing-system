import Link from "next/link";

import type { ViolationDirectoryData } from "@/modules/violations/queries/violations";
import { formatViolationFine, formatViolationStatus } from "@/modules/violations/utils/violation-display";
import { registryPageHref } from "@/lib/registry-directory";
import { ViolationActivationForm } from "./violation-activation-form";

export function ViolationDirectory({ data }: { data: ViolationDirectoryData }) {
  const filters = data.filters;

  return (
    <div className="space-y-5">
      <form action="/violations" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" method="get" role="search">
        <label className="block max-w-xl text-sm font-medium text-slate-800" htmlFor="violation-search-name">
          Search by violation name
          <input
            autoComplete="off"
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            id="violation-search-name"
            maxLength={120}
            name="name"
            placeholder="Enter a violation name"
            type="search"
            defaultValue={filters.name}
          />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800" type="submit">
            Search violations
          </button>
          <Link className="text-sm font-semibold text-teal-800 hover:underline" href="/violations">Clear search</Link>
          <p aria-live="polite" className="text-sm text-slate-600 sm:ml-auto">
            {data.totalCount} {data.totalCount === 1 ? "category" : "categories"}
          </p>
        </div>
      </form>

      {data.items.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div aria-hidden="true" className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-xl font-semibold text-teal-900">V</div>
          <h2 className="mt-4 text-lg font-semibold text-slate-950">
            {filters.name ? "No matching violation categories" : "No violation categories configured"}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
            {filters.name
              ? "Try another name or clear the search."
              : "Create a category using the fine amount authorized for your system. No categories or amounts are preloaded."}
          </p>
        </section>
      ) : (
        <section aria-label="Violation categories" className="space-y-3">
          {data.items.map((violation) => (
            <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 sm:p-5" key={violation.id}>
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-800">Violation category</p>
                    <span className={violation.is_active
                      ? "rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900"
                      : "rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-800"}
                    >
                      {formatViolationStatus(violation.is_active)}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-slate-950">{violation.name}</h2>
                  {violation.description ? (
                    <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-600">{violation.description}</p>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">No description supplied.</p>
                  )}
                  <p className="mt-4 text-lg font-semibold tabular-nums text-slate-950">
                    {formatViolationFine(violation.fine_amount)}
                    <span className="ml-2 text-xs font-normal text-slate-500">Current configured fine</span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-start gap-2 lg:w-48 lg:flex-col">
                  <Link
                    className="inline-flex items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    href={`/violations/${violation.id}/edit`}
                  >
                    Edit category
                  </Link>
                  <ViolationActivationForm isActive={violation.is_active} name={violation.name} violationId={violation.id} />
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {data.pageCount > 1 ? (
        <nav aria-label="Violation category pages" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          {data.page > 1 ? (
            <Link className="font-semibold text-teal-800 hover:underline" href={registryPageHref("/violations", { name: filters.name }, data.page - 1)}>
              Previous
            </Link>
          ) : <span />}
          <span aria-current="page" className="text-slate-600">Page {data.page} of {data.pageCount}</span>
          {data.page < data.pageCount ? (
            <Link className="font-semibold text-teal-800 hover:underline" href={registryPageHref("/violations", { name: filters.name }, data.page + 1)}>
              Next
            </Link>
          ) : <span />}
        </nav>
      ) : null}
    </div>
  );
}
