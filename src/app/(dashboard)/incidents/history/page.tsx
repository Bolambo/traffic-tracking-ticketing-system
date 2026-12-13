import Link from "next/link";

import { IncidentList } from "@/modules/incidents/components/incident-list";
import { requireIncidentAccess } from "@/modules/incidents/services/incident-authorization";
import { getIncidentsByStatus } from "@/modules/incidents/queries/incidents";

export default async function IncidentHistoryPage() {
  await requireIncidentAccess();
  const result = await getIncidentsByStatus("resolved");

  return (
    <div className="space-y-7 pb-10">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Incident management</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Resolved incident history</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Resolved records and their original reporting and resolution details are retained for review.</p>
        </div>
        <Link className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" href="/incidents">Active incidents</Link>
      </header>
      {result.state === "error" ? (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{result.message}</p>
      ) : <IncidentList incidents={result.data} />}
    </div>
  );
}
