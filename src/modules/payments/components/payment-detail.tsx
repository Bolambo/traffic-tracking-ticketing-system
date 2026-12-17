import Link from "next/link";

import { formatLagosDate } from "@/lib/format-lagos-date";
import { formatViolationFine } from "@/modules/violations/utils/violation-display";
import type { PaymentDisplayRow } from "@/types/database";
import { paymentMethodLabel } from "../schemas/payment-input";

export function PaymentDetail({ payment }: { payment: PaymentDisplayRow }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-lg font-semibold text-slate-950">Payment record</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><dt className="text-xs font-semibold uppercase text-slate-500">Payment reference</dt><dd className="mt-1 break-all font-semibold">{payment.payment_reference}</dd></div>
        <div><dt className="text-xs font-semibold uppercase text-slate-500">Receipt reference</dt><dd className="mt-1 break-all font-semibold">{payment.receipt_reference}</dd></div>
        <div><dt className="text-xs font-semibold uppercase text-slate-500">Ticket</dt><dd className="mt-1"><Link className="font-semibold text-teal-800 hover:underline" href={`/tickets/${payment.ticket_id}`}>{payment.ticket_reference}</Link></dd></div>
        <div><dt className="text-xs font-semibold uppercase text-slate-500">Ticket status</dt><dd className="mt-1">{payment.ticket_status === "cancelled" ? "Cancelled after payment" : "Paid"}</dd></div>
        <div><dt className="text-xs font-semibold uppercase text-slate-500">Amount</dt><dd className="mt-1 font-semibold">{formatViolationFine(payment.amount)}</dd></div>
        <div><dt className="text-xs font-semibold uppercase text-slate-500">Method</dt><dd className="mt-1">{paymentMethodLabel(payment.method)}</dd></div>
        <div><dt className="text-xs font-semibold uppercase text-slate-500">Recorded by</dt><dd className="mt-1">{payment.recorder_name}</dd></div>
        <div><dt className="text-xs font-semibold uppercase text-slate-500">Recorded at</dt><dd className="mt-1">{formatLagosDate(payment.paid_at)} WAT</dd></div>
        {payment.transaction_reference ? <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase text-slate-500">Transaction reference</dt><dd className="mt-1 break-all">{payment.transaction_reference}</dd></div> : null}
      </dl>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white" href={`/payments/${payment.id}/receipt`}>View receipt</Link>
        <Link className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700" href="/payments">Payment history</Link>
      </div>
    </section>
  );
}
