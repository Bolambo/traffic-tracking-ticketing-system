import Link from "next/link";

import type { IncidentDisplay } from "../utils/incident-display";
import { getIncidentTypeLabel } from "../utils/incident-display";

function formatIncidentTime(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function IncidentList({ incidents }: { incidents: readonly IncidentDisplay[] }) {
  if (incidents.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
        <h2 className="font-semibold text-slate-900">No incidents in this list</h2>
        <p className="mt-2 text-sm text-slate-600">Incident records will appear here when they are reported.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {incidents.map((incident) => (
        <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={incident.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">{getIncidentTypeLabel(incident.incident_type)}</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950">{incident.road_code} · {incident.road_name}</h2>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${incident.status === "active" ? "bg-amber-100 text-amber-950" : "bg-emerald-100 text-emerald-900"}`}>
              {incident.status === "active" ? "Active" : "Resolved"}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{incident.description}</p>
          <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
            <div><dt className="text-slate-500">Reported by</dt><dd className="mt-1 font-medium text-slate-800">{incident.reporting_officer_name}</dd></div>
            <div><dt className="text-slate-500">Reported at</dt><dd className="mt-1 font-medium text-slate-800">{formatIncidentTime(incident.reported_at)}</dd></div>
            {incident.status === "resolved" ? (
              <>
                <div><dt className="text-slate-500">Resolved by</dt><dd className="mt-1 font-medium text-slate-800">{incident.resolved_by_name ?? "Unavailable"}</dd></div>
                <div><dt className="text-slate-500">Resolved at</dt><dd className="mt-1 font-medium text-slate-800">{incident.resolved_at ? formatIncidentTime(incident.resolved_at) : "Unavailable"}</dd></div>
              </>
            ) : null}
          </dl>
          <Link className="mt-4 inline-block text-sm font-semibold text-teal-800 hover:underline" href={`/incidents/${incident.id}`}>
            View incident details
          </Link>
        </li>
      ))}
    </ul>
  );
}
