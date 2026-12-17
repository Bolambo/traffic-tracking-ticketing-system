import Link from "next/link";

import { formatLagosDate } from "@/lib/format-lagos-date";
import { formatViolationFine } from "@/modules/violations/utils/violation-display";
import type { PaymentDisplayRow } from "@/types/database";
import { paymentMethodLabel } from "../schemas/payment-input";

export function PaymentCardList({ payments }: { payments: readonly PaymentDisplayRow[] }) {
  if (!payments.length) {
    return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center"><p className="font-semibold text-slate-800">No payments recorded yet</p><p className="mt-2 text-sm text-slate-600">Completed full payments will appear here.</p></div>;
  }
  return (
    <ul className="space-y-3">
      {payments.map((payment) => (
        <li key={payment.id}>
          <Link className="block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-300 hover:bg-teal-50/30" href={`/payments/${payment.id}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-all font-semibold text-teal-900">{payment.receipt_reference}</p>
                <p className="mt-1 text-sm text-slate-800">{payment.ticket_reference} · {payment.offender_name} · {payment.vehicle_registration_number}</p>
                <p className="mt-1 text-xs text-slate-600">{paymentMethodLabel(payment.method)} · {payment.recorder_name} · {formatLagosDate(payment.paid_at)} WAT</p>
              </div>
              <span className="text-sm font-semibold tabular-nums text-slate-900">{formatViolationFine(payment.amount)}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
