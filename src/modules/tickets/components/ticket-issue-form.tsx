"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";

import { formatViolationFine } from "@/modules/violations/utils/violation-display";
import { issueTicketAction, type TicketActionState } from "../actions/tickets";
import { TicketLookupField } from "./ticket-lookup-field";
import type { TicketLookupKind, TicketLookupOption } from "../actions/ticket-lookups";

const initialState: TicketActionState = {};
const textClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100";

const lookupLabels: Array<{ kind: TicketLookupKind; key: "vehicle" | "offender" | "violation" | "road"; label: string; createHref?: string }> = [
  { kind: "vehicle", key: "vehicle", label: "Vehicle", createHref: "/vehicles/new" },
  { kind: "offender", key: "offender", label: "Offender", createHref: "/offenders/new" },
  { kind: "violation", key: "violation", label: "Active violation" },
  { kind: "road", key: "road", label: "Active road" },
];

export function TicketIssueForm() {
  const [state, formAction, pending] = useActionState(issueTicketAction, initialState);
  const submissionInFlight = useRef(false);
  const [step, setStep] = useState<"details" | "review">("details");
  const [selected, setSelected] = useState<Record<typeof lookupLabels[number]["key"], TicketLookupOption | null>>({
    vehicle: null,
    offender: null,
    violation: null,
    road: null,
  });
  const [occurredAt, setOccurredAt] = useState("");
  const [description, setDescription] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!pending) submissionInFlight.current = false;
  }, [pending]);

  function reviewTicket() {
    if (Object.values(selected).some((value) => !value)) {
      setValidationError("Select a vehicle, offender, active violation and road before reviewing.");
      return;
    }
    if (!occurredAt || !description.trim()) {
      setValidationError("Enter the occurrence date/time and a description before reviewing.");
      return;
    }
    setValidationError("");
    setStep("review");
  }

  if (state.success && state.ticketId) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5" role="status">
        <h2 className="font-semibold text-emerald-950">Ticket issued</h2>
        <p className="mt-2 text-sm text-emerald-900">{state.success}</p>
        <Link className="mt-4 inline-flex rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white" href={`/tickets/${state.ticketId}`}>View ticket</Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" onSubmit={(event) => {
      if (step === "details") {
        event.preventDefault();
        reviewTicket();
        return;
      }
      if (submissionInFlight.current) {
        event.preventDefault();
        return;
      }
      submissionInFlight.current = true;
    }}>
      {step === "details" ? (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            {lookupLabels.map(({ kind, key, label, createHref }) => (
              <TicketLookupField
                createHref={createHref}
                key={key}
                kind={kind}
                label={label}
                onSelect={(option) => setSelected((current) => ({ ...current, [key]: option }))}
                selected={selected[key]}
              />
            ))}
          </div>
          <label className="block text-sm font-medium text-slate-800" htmlFor="ticket-occurred-at">
            Violation date and time
            <input className={textClass} id="ticket-occurred-at" onChange={(event) => setOccurredAt(event.currentTarget.value)} required type="datetime-local" value={occurredAt} />
            <span className="mt-1 block text-xs font-normal text-slate-500">Enter the occurrence time in Nigeria local time (WAT).</span>
          </label>
          <label className="block text-sm font-medium text-slate-800" htmlFor="ticket-description">
            Violation description
            <textarea className={`${textClass} min-h-28`} id="ticket-description" maxLength={2000} onChange={(event) => setDescription(event.currentTarget.value)} required value={description} />
            <span className="mt-1 block text-xs font-normal text-slate-500">Describe the observed violation. This text is retained with the issued ticket.</span>
          </label>
        </>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5" aria-label="Ticket review">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-800">Review before issue</p>
            <h2 className="mt-2 text-lg font-semibold text-slate-950">Confirm the ticket details</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              {lookupLabels.map(({ key, label }) => (
                <div key={key}><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-1 text-sm font-semibold text-slate-900">{selected[key]?.label ?? "Not selected"}</dd><dd className="mt-1 text-xs text-slate-600">{selected[key]?.detail}</dd></div>
              ))}
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Violation date and time (WAT)</dt><dd className="mt-1 text-sm text-slate-900">{occurredAt.replace("T", " ")}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current configured fine</dt><dd className="mt-1 text-sm font-semibold text-slate-900">{selected.violation?.fineAmount !== undefined ? formatViolationFine(selected.violation.fineAmount) : "Confirmed by database at issue time"}</dd><dd className="mt-1 text-xs text-slate-600">The final fine and violation name are snapshotted by the database when you issue.</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Description</dt><dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-900">{description}</dd></div>
            </dl>
          </section>
          <input name="vehicleId" type="hidden" value={selected.vehicle?.id ?? ""} />
          <input name="offenderId" type="hidden" value={selected.offender?.id ?? ""} />
          <input name="violationTypeId" type="hidden" value={selected.violation?.id ?? ""} />
          <input name="roadId" type="hidden" value={selected.road?.id ?? ""} />
          <input name="occurredAt" type="hidden" value={occurredAt} />
          <input name="description" type="hidden" value={description} />
        </>
      )}

      {validationError ? <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">{validationError}</p> : null}
      {state.error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state.error}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        {step === "details" ? (
          <button className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800" onClick={reviewTicket} type="button">Review ticket</button>
        ) : (
          <>
            <button className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => setStep("details")} type="button">Edit details</button>
            <button className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={pending} type="submit">{pending ? "Issuing ticket…" : "Issue ticket"}</button>
          </>
        )}
        <Link className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" href="/tickets">Cancel</Link>
      </div>
    </form>
  );
}
