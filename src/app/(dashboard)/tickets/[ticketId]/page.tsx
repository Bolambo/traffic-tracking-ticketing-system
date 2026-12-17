import Link from "next/link";
import { notFound } from "next/navigation";

import { requireTicketReadAccess } from "@/modules/tickets/services/ticket-authorization";
import { canCancelTickets } from "@/modules/tickets/utils/ticket-access";
import { isTicketId } from "@/modules/tickets/schemas/ticket-input";
import { getTicketById } from "@/modules/tickets/queries/tickets";
import { TicketCancelForm } from "@/modules/tickets/components/ticket-cancel-form";
import { TicketDocument } from "@/modules/tickets/components/ticket-document";
import { TicketPrintButton } from "@/modules/tickets/components/ticket-print-button";

export default async function TicketDetailsPage({ params }: { params: Promise<{ ticketId: string }> }) {
  const profile = await requireTicketReadAccess();
  const { ticketId } = await params;
  if (!isTicketId(ticketId)) notFound();
  const result = await getTicketById(ticketId);
  if (result.state === "error") return <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{result.message}</p>;
  if (!result.data) notFound();
  const ticket = result.data;

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-10">
      <div className="print-hidden flex flex-wrap items-center justify-between gap-3">
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/tickets">← Ticket directory</Link>
        <div className="flex gap-2"><Link className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" href={`/tickets/${ticket.id}/print`}>Print view</Link><TicketPrintButton /></div>
      </div>
      <TicketDocument ticket={ticket} />
      {canCancelTickets(profile.role) && ticket.status !== "cancelled" ? <TicketCancelForm ticketId={ticket.id} /> : null}
      {ticket.status === "cancelled" ? <p className="print-hidden rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">This ticket was cancelled. Its reference, ticket record and audit history are retained.</p> : null}
    </div>
  );
}
