import Link from "next/link";

import { requireTicketIssueAccess } from "@/modules/tickets/services/ticket-authorization";
import { TicketIssueForm } from "@/modules/tickets/components/ticket-issue-form";

export default async function NewTicketPage() {
  await requireTicketIssueAccess();

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/tickets">← Ticket directory</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Ticketing</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Issue a traffic ticket</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Select the offender explicitly, review the saved details, then issue. The database supplies the ticket reference, issuer, issue time, status and fine snapshot.</p>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <TicketIssueForm />
      </section>
    </div>
  );
}
