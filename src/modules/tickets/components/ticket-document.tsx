import { formatLagosDate } from "@/lib/format-lagos-date";
import { formatViolationFine } from "@/modules/violations/utils/violation-display";
import type { TicketDisplayRow } from "@/types/database";
import { TicketStatusBadge } from "./ticket-status-badge";

export function TicketDocument({ ticket, printable = false }: { ticket: TicketDisplayRow; printable?: boolean }) {
  return (
    <article className={`print-sheet rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 ${printable ? "mx-auto max-w-3xl" : ""}`}>
      <header className="border-b-2 border-slate-900 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-800">Traffic Tracking and Ticket System</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Traffic violation ticket</h1>
        <p className="mt-2 break-all text-lg font-bold tracking-wide text-slate-900">{ticket.ticket_reference}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <TicketStatusBadge status={ticket.status} />
          <p className="text-sm font-semibold text-slate-900">Fine snapshot: {formatViolationFine(ticket.fine_amount_snapshot)}</p>
        </div>
      </header>

      <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Offender</h2>
          <p className="mt-1 font-semibold text-slate-950">{ticket.offender_name}</p>
          <p className="mt-1 text-sm text-slate-700">Driver&apos;s licence: {ticket.offender_driver_license_number ?? "Not recorded"}</p>
        </section>
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vehicle</h2>
          <p className="mt-1 font-semibold text-slate-950">{ticket.vehicle_registration_number}</p>
          <p className="mt-1 text-sm text-slate-700">{[ticket.vehicle_make, ticket.vehicle_model, ticket.vehicle_type, ticket.vehicle_colour].filter(Boolean).join(" · ")}</p>
        </section>
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Violation</h2>
          <p className="mt-1 font-semibold text-slate-950">{ticket.violation_name_snapshot}</p>
          <p className="mt-1 text-sm text-slate-700">Fine at issue: {formatViolationFine(ticket.fine_amount_snapshot)}</p>
        </section>
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Location and occurrence</h2>
          <p className="mt-1 text-sm text-slate-900">{ticket.road_name ? `${ticket.road_code} · ${ticket.road_name} · ${ticket.road_area}` : "Location not recorded"}</p>
          <p className="mt-1 text-sm text-slate-700">{formatLagosDate(ticket.occurred_at)} (WAT)</p>
        </section>
        <section className="sm:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Description</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-900">{ticket.description}</p>
        </section>
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Issuing officer</h2>
          <p className="mt-1 text-sm font-semibold text-slate-900">{ticket.issuing_officer_name}</p>
          <p className="mt-1 text-sm text-slate-700">Issued {formatLagosDate(ticket.issued_at)} (WAT)</p>
        </section>
        {ticket.status === "cancelled" ? (
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Cancellation</h2>
            <p className="mt-1 text-sm font-semibold text-slate-900">{ticket.cancellation_reason}</p>
            {ticket.cancelled_by_name ? <p className="mt-1 text-sm text-slate-700">By {ticket.cancelled_by_name}</p> : null}
            {ticket.cancelled_at ? <p className="mt-1 text-sm text-slate-700">Cancelled {formatLagosDate(ticket.cancelled_at)} (WAT)</p> : null}
          </section>
        ) : null}
      </div>

      <footer className="mt-6 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-600">
        <p><span className="font-semibold text-slate-800">Payment:</span> Status is {ticket.status}. Follow payment instructions issued through the agency&apos;s authorized channel. This system does not record payments in Phase 7.</p>
        <p className="mt-2 font-medium text-slate-700">Demonstration record. Confirm the ticket&apos;s validity with the issuing agency.</p>
        <p className="mt-2">Printed {formatLagosDate(new Date().toISOString())} (WAT)</p>
      </footer>
    </article>
  );
}
