"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";

import { formatViolationFine } from "@/modules/violations/utils/violation-display";
import type { TicketDisplayRow } from "@/types/database";
import { recordTicketPaymentAction, type PaymentActionState } from "../actions/payments";
import { parsePaymentAmount, parsePaymentMethod, paymentMethodLabel } from "../schemas/payment-input";

const initialState: PaymentActionState = {};
const textClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100";

export function PaymentRecordForm({ ticket }: { ticket: TicketDisplayRow }) {
  const [state, formAction, pending] = useActionState(recordTicketPaymentAction, initialState);
  const [step, setStep] = useState<"details" | "review">("details");
  const [amount, setAmount] = useState(ticket.fine_amount_snapshot.toFixed(2));
  const [method, setMethod] = useState("bank_transfer");
  const [transactionReference, setTransactionReference] = useState("");
  const [validationError, setValidationError] = useState("");
  const submissionInFlight = useRef(false);

  useEffect(() => {
    if (!pending) submissionInFlight.current = false;
  }, [pending]);

  function reviewPayment() {
    if (parsePaymentAmount(amount) === null) {
      setValidationError("Enter the positive full fine amount with no more than two decimal places.");
      return;
    }
    if (!parsePaymentMethod(method)) {
      setValidationError("Choose a supported payment method.");
      return;
    }
    setValidationError("");
    setStep("review");
  }

  if (state.success && state.paymentId) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5" role="status">
        <h2 className="font-semibold text-emerald-950">Payment recorded</h2>
        <p className="mt-2 text-sm text-emerald-900">{state.success}</p>
        <Link className="mt-4 inline-flex rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white" href={`/payments/${state.paymentId}/receipt`}>View and print receipt</Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" onSubmit={(event) => {
      if (step === "details") {
        event.preventDefault();
        reviewPayment();
        return;
      }
      if (submissionInFlight.current) {
        event.preventDefault();
        return;
      }
      submissionInFlight.current = true;
    }}>
      <input name="ticketId" type="hidden" value={ticket.id} />
      {step === "details" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-800" htmlFor="payment-amount">
            Full amount received (NGN)
            <input className={textClass} id="payment-amount" inputMode="decimal" maxLength={13} onChange={(event) => setAmount(event.currentTarget.value)} required value={amount} />
          </label>
          <label className="text-sm font-medium text-slate-800" htmlFor="payment-method">
            Payment method
            <select className={textClass} id="payment-method" onChange={(event) => setMethod(event.currentTarget.value)} value={method}>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="pos">POS</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="text-sm font-medium text-slate-800 sm:col-span-2" htmlFor="payment-transaction-reference">
            Transaction reference <span className="font-normal text-slate-500">(optional)</span>
            <input className={textClass} id="payment-transaction-reference" maxLength={120} onChange={(event) => setTransactionReference(event.currentTarget.value)} value={transactionReference} />
          </label>
        </div>
      ) : (
        <section aria-label="Payment review" className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-800">Verify payment details</p>
          <h2 className="mt-2 text-lg font-semibold text-slate-950">Confirm full payment</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><dt className="text-xs font-semibold uppercase text-slate-500">Ticket</dt><dd className="mt-1 font-semibold">{ticket.ticket_reference}</dd></div>
            <div><dt className="text-xs font-semibold uppercase text-slate-500">Offender</dt><dd className="mt-1">{ticket.offender_name}</dd></div>
            <div><dt className="text-xs font-semibold uppercase text-slate-500">Vehicle</dt><dd className="mt-1">{ticket.vehicle_registration_number}</dd></div>
            <div><dt className="text-xs font-semibold uppercase text-slate-500">Violation</dt><dd className="mt-1">{ticket.violation_name_snapshot}</dd></div>
            <div><dt className="text-xs font-semibold uppercase text-slate-500">Fine snapshot</dt><dd className="mt-1 font-semibold">{formatViolationFine(ticket.fine_amount_snapshot)}</dd></div>
            <div><dt className="text-xs font-semibold uppercase text-slate-500">Amount received</dt><dd className="mt-1 font-semibold">NGN {amount}</dd></div>
            <div><dt className="text-xs font-semibold uppercase text-slate-500">Method</dt><dd className="mt-1">{parsePaymentMethod(method) ? paymentMethodLabel(parsePaymentMethod(method)!) : "Invalid"}</dd></div>
            {transactionReference.trim() ? <div><dt className="text-xs font-semibold uppercase text-slate-500">Transaction reference</dt><dd className="mt-1 break-all">{transactionReference.trim()}</dd></div> : null}
          </dl>
          <input name="amount" type="hidden" value={amount} />
          <input name="method" type="hidden" value={method} />
          <input name="transactionReference" type="hidden" value={transactionReference} />
        </section>
      )}

      {validationError ? <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">{validationError}</p> : null}
      {state.error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state.error}</p> : null}
      <div className="flex flex-wrap gap-3">
        {step === "details" ? <button className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white" onClick={reviewPayment} type="button">Review payment</button> : <>
          <button className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700" onClick={() => setStep("details")} type="button">Edit payment details</button>
          <button className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={pending} type="submit">{pending ? "Recording payment…" : "Confirm and record payment"}</button>
        </>}
      </div>
    </form>
  );
}
