import Link from "next/link";

import { requireTicketReadAccess } from "@/modules/tickets/services/ticket-authorization";
import { canIssueTickets } from "@/modules/tickets/utils/ticket-access";
import { getTicketDirectory } from "@/modules/tickets/queries/tickets";
import { TicketDirectory } from "@/modules/tickets/components/ticket-directory";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function TicketsPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireTicketReadAccess();
  const params = await searchParams;
  const result = await getTicketDirectory({
    search: first(params.search),
    status: first(params.status),
    vehicleId: first(params.vehicleId),
    offenderId: first(params.offenderId),
    page: first(params.page),
  });

  return (
    <div className="space-y-7 pb-10">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Ticketing</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Traffic tickets</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Search and review issued ticket records. Ticket references, issuer identity and fine snapshots are generated and preserved by the database.</p>
        </div>
        {canIssueTickets(profile.role) ? <Link className="inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800" href="/tickets/new">Issue new ticket</Link> : null}
      </header>

      {result.state === "error" ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert"><p className="font-semibold">Ticket records unavailable</p><p className="mt-1">{result.message}</p></div> : <TicketDirectory canIssue={canIssueTickets(profile.role)} data={result.data} />}
    </div>
  );
}
