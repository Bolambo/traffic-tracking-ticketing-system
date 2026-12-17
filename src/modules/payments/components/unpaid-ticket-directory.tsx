import Link from "next/link";

import { formatLagosDate } from "@/lib/format-lagos-date";
import { formatViolationFine } from "@/modules/violations/utils/violation-display";
import { registryPageHref } from "@/lib/registry-directory";
import type { UnpaidTicketDirectoryData } from "../queries/payments";

export function UnpaidTicketDirectory({ data, selectedId }: { data: UnpaidTicketDirectoryData; selectedId: string }) {
  return (
    <div className="space-y-4">
      <form action="/payments/new" className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row" method="get" role="search">
        <label className="flex-1 text-sm font-medium text-slate-800" htmlFor="unpaid-ticket-search">
          Find an Unpaid ticket
          <input autoComplete="off" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" defaultValue={data.search} id="unpaid-ticket-search" maxLength={120} name="search" placeholder="Ticket reference, offender or vehicle" type="search" />
        </label>
        <button className="self-end rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white" type="submit">Search unpaid tickets</button>
      </form>
      {data.items.length ? (
        <ul className="space-y-3">
          {data.items.map((ticket) => (
            <li key={ticket.id}>
              <Link aria-current={selectedId === ticket.id ? "true" : undefined} className={`block rounded-xl border p-4 ${selectedId === ticket.id ? "border-teal-700 bg-teal-50" : "border-slate-200 bg-white hover:border-teal-300"}`} href={`/payments/new?ticketId=${encodeURIComponent(ticket.id)}${data.search ? `&search=${encodeURIComponent(data.search)}` : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="font-semibold text-teal-900">{ticket.ticket_reference}</p><p className="mt-1 text-sm text-slate-800">{ticket.offender_name} · {ticket.vehicle_registration_number}</p><p className="mt-1 text-xs text-slate-600">{ticket.violation_name_snapshot} · Issued {formatLagosDate(ticket.issued_at)} WAT</p></div>
                  <span className="font-semibold text-slate-900">{formatViolationFine(ticket.fine_amount_snapshot)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center"><p className="font-semibold text-slate-800">No unpaid tickets found</p><p className="mt-2 text-sm text-slate-600">Only unpaid tickets can be selected for payment.</p></div>
      )}
      {data.pageCount > 1 ? (
        <nav aria-label="Unpaid ticket pages" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          {data.page > 1 ? <Link className="font-semibold text-teal-800 hover:underline" href={registryPageHref("/payments/new", { search: data.search, ticketId: selectedId }, data.page - 1)}>Previous</Link> : <span />}
          <span>Page {data.page} of {data.pageCount}</span>
          {data.page < data.pageCount ? <Link className="font-semibold text-teal-800 hover:underline" href={registryPageHref("/payments/new", { search: data.search, ticketId: selectedId }, data.page + 1)}>Next</Link> : <span />}
        </nav>
      ) : null}
    </div>
  );
}
