import Link from "next/link";
import { notFound } from "next/navigation";

import { IncidentEvidenceLinks } from "@/modules/incidents/components/incident-evidence-links";
import { IncidentResolutionForm } from "@/modules/incidents/components/incident-resolution-form";
import { getIncidentById } from "@/modules/incidents/queries/incidents";
import { requireIncidentAccess } from "@/modules/incidents/services/incident-authorization";
import { canResolveIncident, canViewIncident } from "@/modules/incidents/utils/incident-permissions";
import { getIncidentTypeLabel } from "@/modules/incidents/utils/incident-display";

function formatIncidentTime(value: string | null): string {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default async function IncidentDetailsPage({
  params,
}: {
  params: Promise<{ incidentId: string }>;
}) {
  const profile = await requireIncidentAccess();
  const { incidentId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(incidentId)) notFound();

  const result = await getIncidentById(incidentId);
  if (result.state === "error") {
    return <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{result.message}</p>;
  }
  if (!result.data || !canViewIncident(profile, result.data)) notFound();

  const incident = result.data;
  const canResolve = canResolveIncident(profile, incident);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href={incident.status === "active" ? "/incidents" : "/incidents/history"}>← Incident list</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">{getIncidentTypeLabel(incident.incident_type)}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{incident.road_code} · {incident.road_name}</h1>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="font-semibold text-slate-950">Incident details</h2>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${incident.status === "active" ? "bg-amber-100 text-amber-950" : "bg-emerald-100 text-emerald-900"}`}>
            {incident.status === "active" ? "Active" : "Resolved"}
          </span>
        </div>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">{incident.description}</p>
        <dl className="mt-5 grid gap-4 border-t border-slate-200 pt-5 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-slate-500">Reporting officer</dt><dd className="mt-1 font-medium text-slate-900">{incident.reporting_officer_name}</dd></div>
          <div><dt className="text-xs text-slate-500">Reported at</dt><dd className="mt-1 font-medium text-slate-900">{formatIncidentTime(incident.reported_at)}</dd></div>
          {incident.status === "resolved" ? (
            <>
              <div><dt className="text-xs text-slate-500">Resolved by</dt><dd className="mt-1 font-medium text-slate-900">{incident.resolved_by_name ?? "Unavailable"}</dd></div>
              <div><dt className="text-xs text-slate-500">Resolved at</dt><dd className="mt-1 font-medium text-slate-900">{formatIncidentTime(incident.resolved_at)}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Resolution notes</dt><dd className="mt-1 whitespace-pre-wrap font-medium text-slate-900">{incident.resolution_notes || "No resolution notes supplied."}</dd></div>
            </>
          ) : null}
        </dl>
        <IncidentEvidenceLinks evidence={incident.evidence} />
        {canResolve ? <div className="mt-5"><IncidentResolutionForm incidentId={incident.id} /></div> : null}
      </section>
    </div>
  );
}
