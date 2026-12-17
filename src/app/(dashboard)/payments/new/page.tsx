import Link from "next/link";

import { PaymentRecordForm } from "@/modules/payments/components/payment-record-form";
import { UnpaidTicketDirectory } from "@/modules/payments/components/unpaid-ticket-directory";
import { getTicketById } from "@/modules/tickets/queries/tickets";
import { getUnpaidTicketDirectory } from "@/modules/payments/queries/payments";
import { requirePaymentRecordAccess } from "@/modules/payments/services/payment-authorization";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function first(value: string | string[] | undefined): string | undefined { return Array.isArray(value) ? value[0] : value; }

export default async function NewPaymentPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePaymentRecordAccess();
  const params = await searchParams;
  const ticketId = first(params.ticketId) ?? "";
  const [directory, selectedResult] = await Promise.all([
    getUnpaidTicketDirectory({ search: first(params.search), page: first(params.page) }),
    ticketId ? getTicketById(ticketId) : Promise.resolve(null),
  ]);
  const selectedTicket = selectedResult?.state === "available" && selectedResult.data?.status === "unpaid"
    ? selectedResult.data
    : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <div><Link className="text-sm font-medium text-teal-800 hover:underline" href="/payments">← Payment history</Link><p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Manual payment</p><h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Record a full ticket payment</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Select and verify an unpaid ticket. The database checks the amount against its original fine snapshot and saves the payment and Paid status together.</p></div>
      {directory.state === "error" ? <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950" role="alert">{directory.message}</div> : <UnpaidTicketDirectory data={directory.data} selectedId={ticketId} />}
      {ticketId && !selectedTicket ? <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950" role="status">That ticket is unavailable or is no longer Unpaid. Refresh the unpaid-ticket list before recording a payment.</p> : null}
      {selectedTicket ? <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div><h2 className="text-lg font-semibold text-slate-950">Verify the ticket and payment</h2><p className="mt-1 text-sm text-slate-600">Ticket {selectedTicket.ticket_reference} · {selectedTicket.offender_name} · {selectedTicket.vehicle_registration_number} · {selectedTicket.violation_name_snapshot}</p></div><PaymentRecordForm ticket={selectedTicket} /></section> : null}
    </div>
  );
}
