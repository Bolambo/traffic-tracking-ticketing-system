import Link from "next/link";

import { registryPageHref } from "@/lib/registry-directory";
import { paymentMethodLabel } from "../schemas/payment-input";
import type { PaymentDirectoryData } from "../queries/payments";
import { PaymentCardList } from "./payment-card-list";

export function PaymentDirectory({ data }: { data: PaymentDirectoryData }) {
  const { filters } = data;
  return (
    <div className="space-y-5">
      <form action="/payments" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" method="get" role="search">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <label className="block text-sm font-medium text-slate-800" htmlFor="payment-search">
            Search payment, receipt, ticket, offender or vehicle
            <input autoComplete="off" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100" defaultValue={filters.search} id="payment-search" maxLength={120} name="search" placeholder="Reference, name or registration" type="search" />
          </label>
          <label className="block text-sm font-medium text-slate-800" htmlFor="payment-method">
            Method
            <select className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm" defaultValue={filters.method} id="payment-method" name="method">
              <option value="">All methods</option>
              {(["bank_transfer", "pos", "cash", "other"] as const).map((method) => <option key={method} value={method}>{paymentMethodLabel(method)}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800" type="submit">Search payments</button>
          <Link className="text-sm font-semibold text-teal-800 hover:underline" href="/payments">Clear search</Link>
          <p className="text-sm text-slate-600 sm:ml-auto">{data.totalCount} {data.totalCount === 1 ? "payment" : "payments"}</p>
        </div>
      </form>
      <PaymentCardList payments={data.items} />
      {data.pageCount > 1 ? (
        <nav aria-label="Payment pages" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          {data.page > 1 ? <Link className="font-semibold text-teal-800 hover:underline" href={registryPageHref("/payments", { search: filters.search, method: filters.method }, data.page - 1)}>Previous</Link> : <span />}
          <span aria-current="page" className="text-slate-600">Page {data.page} of {data.pageCount}</span>
          {data.page < data.pageCount ? <Link className="font-semibold text-teal-800 hover:underline" href={registryPageHref("/payments", { search: filters.search, method: filters.method }, data.page + 1)}>Next</Link> : <span />}
        </nav>
      ) : null}
    </div>
  );
}
