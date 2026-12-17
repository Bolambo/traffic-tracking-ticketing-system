import Link from "next/link";

import { registryPageHref } from "@/lib/registry-directory";
import type { TicketDirectoryData } from "../queries/tickets";
import { TicketCardList } from "./ticket-card-list";

export function TicketDirectory({ data, canIssue }: { data: TicketDirectoryData; canIssue: boolean }) {
  const filters = data.filters;

  return (
    <div className="space-y-5">
      <form action="/tickets" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" method="get" role="search">
        {filters.vehicleId ? <input name="vehicleId" type="hidden" value={filters.vehicleId} /> : null}
        {filters.offenderId ? <input name="offenderId" type="hidden" value={filters.offenderId} /> : null}
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <label className="block text-sm font-medium text-slate-800" htmlFor="ticket-search">
            Search reference, offender or vehicle registration
            <input autoComplete="off" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100" defaultValue={filters.search} id="ticket-search" maxLength={120} name="search" placeholder="e.g. OSCAR-20261217-12 or KAA123BC" type="search" />
          </label>
          <label className="block text-sm font-medium text-slate-800" htmlFor="ticket-status">
            Status
            <select className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm" defaultValue={filters.status} id="ticket-status" name="status">
              <option value="">All statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800" type="submit">Search tickets</button>
          <Link className="text-sm font-semibold text-teal-800 hover:underline" href={filters.vehicleId ? `/tickets?vehicleId=${encodeURIComponent(filters.vehicleId)}` : filters.offenderId ? `/tickets?offenderId=${encodeURIComponent(filters.offenderId)}` : "/tickets"}>Clear search</Link>
          <p aria-live="polite" className="text-sm text-slate-600 sm:ml-auto">{data.totalCount} {data.totalCount === 1 ? "ticket" : "tickets"}</p>
        </div>
      </form>

      <TicketCardList tickets={data.items} emptyTitle={filters.search || filters.status ? "No tickets match these filters" : "No tickets issued yet"} emptyDescription={filters.search || filters.status ? "Change the search or status filter and try again." : "Tickets issued by authorized staff will appear here."} />

      {data.pageCount > 1 ? (
        <nav aria-label="Ticket pages" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          {data.page > 1 ? <Link className="font-semibold text-teal-800 hover:underline" href={registryPageHref("/tickets", { search: filters.search, status: filters.status, vehicleId: filters.vehicleId, offenderId: filters.offenderId }, data.page - 1)}>Previous</Link> : <span />}
          <span aria-current="page" className="text-slate-600">Page {data.page} of {data.pageCount}</span>
          {data.page < data.pageCount ? <Link className="font-semibold text-teal-800 hover:underline" href={registryPageHref("/tickets", { search: filters.search, status: filters.status, vehicleId: filters.vehicleId, offenderId: filters.offenderId }, data.page + 1)}>Next</Link> : <span />}
        </nav>
      ) : null}

      {canIssue ? <Link className="inline-flex rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800" href="/tickets/new">Issue a new ticket</Link> : null}
    </div>
  );
}
