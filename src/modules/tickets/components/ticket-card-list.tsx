import Link from "next/link";

import { formatLagosDate } from "@/lib/format-lagos-date";
import { formatViolationFine } from "@/modules/violations/utils/violation-display";
import type { TicketDisplayRow } from "@/types/database";
import { TicketStatusBadge } from "./ticket-status-badge";

export function TicketCardList({
  tickets,
  emptyTitle = "No tickets found",
  emptyDescription = "Issued tickets will appear here.",
}: {
  tickets: readonly TicketDisplayRow[];
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (tickets.length === 0) {
    return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center"><p className="font-semibold text-slate-800">{emptyTitle}</p><p className="mt-2 text-sm text-slate-600">{emptyDescription}</p></div>;
  }

  return (
    <ul className="space-y-3">
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          <Link className="block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-300 hover:bg-teal-50/30" href={`/tickets/${ticket.id}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-all font-semibold tracking-wide text-teal-900">{ticket.ticket_reference}</p>
                <p className="mt-1 text-sm text-slate-800">{ticket.violation_name_snapshot} · {ticket.vehicle_registration_number}</p>
                <p className="mt-1 text-xs text-slate-600">{ticket.offender_name} · {formatLagosDate(ticket.issued_at)}</p>
              </div>
              <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                <TicketStatusBadge status={ticket.status} />
                <span className="text-sm font-semibold tabular-nums text-slate-900">{formatViolationFine(ticket.fine_amount_snapshot)}</span>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
