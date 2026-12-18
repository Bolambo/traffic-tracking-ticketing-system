import { formatLagosDate } from "@/lib/format-lagos-date";
import { formatViolationFine } from "@/modules/violations/utils/violation-display";
import type { PaymentDisplayRow } from "@/types/database";
import { paymentMethodLabel } from "../schemas/payment-input";

export function ReceiptDocument({ payment }: { payment: PaymentDisplayRow }) {
  return (
    <article className="print-sheet mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <header className="border-b-2 border-slate-900 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-800">Traffic Tracking and Ticket System</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Traffic fine payment receipt</h1>
        <p className="mt-3 break-all text-lg font-bold text-slate-900">{payment.receipt_reference}</p>
        <p className="mt-1 break-all text-sm text-slate-700">Payment reference: {payment.payment_reference}</p>
      </header>
      <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ticket</dt><dd className="mt-1 font-semibold text-slate-950">{payment.ticket_reference}</dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payment status</dt><dd className="mt-1 font-semibold text-emerald-800">Recorded · ticket {payment.ticket_status === "cancelled" ? "Cancelled after payment" : "Paid"}</dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Offender</dt><dd className="mt-1 font-semibold text-slate-950">{payment.offender_name}</dd><dd className="mt-1 text-sm text-slate-700">Driver&apos;s licence: {payment.offender_driver_license_number ?? "Not recorded"}</dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vehicle</dt><dd className="mt-1 font-semibold text-slate-950">{payment.vehicle_registration_number}</dd><dd className="mt-1 text-sm text-slate-700">{[payment.vehicle_make, payment.vehicle_model, payment.vehicle_type].filter(Boolean).join(" · ")}</dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Violation</dt><dd className="mt-1 font-semibold text-slate-950">{payment.violation_name_snapshot}</dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Amount paid</dt><dd className="mt-1 text-lg font-bold text-slate-950">{formatViolationFine(payment.amount)}</dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Method</dt><dd className="mt-1 text-slate-900">{paymentMethodLabel(payment.method)}</dd>{payment.transaction_reference ? <dd className="mt-1 break-all text-sm text-slate-700">Transaction reference: {payment.transaction_reference}</dd> : null}</div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payment time</dt><dd className="mt-1 text-slate-900">{formatLagosDate(payment.paid_at)} WAT</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recorded by</dt><dd className="mt-1 text-slate-900">{payment.recorder_name}</dd></div>
      </dl>
      <footer className="mt-7 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-600">
        <p>This receipt confirms a manually recorded full payment against the ticket fine snapshot. Keep it with the original ticket reference.</p>
        <p className="mt-2">Printed {formatLagosDate(new Date().toISOString())} WAT</p>
      </footer>
    </article>
  );
}
