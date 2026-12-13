import Link from "next/link";

import { IncidentForm } from "@/modules/incidents/components/incident-form";
import { requireIncidentAccess } from "@/modules/incidents/services/incident-authorization";
import { getActiveRoadOptions } from "@/modules/roads/queries/road-management";

export default async function NewIncidentPage() {
  await requireIncidentAccess();
  const roads = await getActiveRoadOptions();

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/incidents">← Active incidents</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Incident management</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Report an incident</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">The server records the reporting identity and time. An incident does not alter traffic-condition calculations.</p>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        {roads.state === "error" ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="alert">{roads.message}</p>
        ) : <IncidentForm roads={roads.data} />}
      </section>
    </div>
  );
}
