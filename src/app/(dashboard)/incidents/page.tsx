import Link from "next/link";

import { IncidentList } from "@/modules/incidents/components/incident-list";
import { requireIncidentAccess } from "@/modules/incidents/services/incident-authorization";
import { getIncidentsByStatus } from "@/modules/incidents/queries/incidents";

export default async function ActiveIncidentsPage() {
  await requireIncidentAccess();
  const result = await getIncidentsByStatus("active");

  return (
    <div className="space-y-7 pb-10">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Incident management</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Active incidents</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Operational disruptions are recorded separately and do not change reported road conditions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800" href="/incidents/new">Report an incident</Link>
          <Link className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" href="/incidents/history">Resolved history</Link>
        </div>
      </header>
      {result.state === "error" ? (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{result.message}</p>
      ) : <IncidentList incidents={result.data} />}
    </div>
  );
}
