import Link from "next/link";
import { notFound } from "next/navigation";

import { requireTicketReadAccess } from "@/modules/tickets/services/ticket-authorization";
import { isTicketId } from "@/modules/tickets/schemas/ticket-input";
import { getTicketById } from "@/modules/tickets/queries/tickets";
import { TicketDocument } from "@/modules/tickets/components/ticket-document";
import { TicketPrintButton } from "@/modules/tickets/components/ticket-print-button";

export default async function TicketPrintPage({ params }: { params: Promise<{ ticketId: string }> }) {
  await requireTicketReadAccess();
  const { ticketId } = await params;
  if (!isTicketId(ticketId)) notFound();
  const result = await getTicketById(ticketId);
  if (result.state === "error") return <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{result.message}</p>;
  if (!result.data) notFound();

  return (
    <div className="space-y-4 pb-10">
      <div className="print-hidden mx-auto flex max-w-3xl justify-between"><Link className="text-sm font-medium text-teal-800 hover:underline" href={`/tickets/${ticketId}`}>← Ticket details</Link><TicketPrintButton /></div>
      <TicketDocument printable ticket={result.data} />
    </div>
  );
}
