"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { RoadRow } from "@/types/database";
import { createIncidentAction, type IncidentActionState } from "../actions/incidents";

const initialState: IncidentActionState = {};

export function IncidentForm({ roads }: { roads: readonly Pick<RoadRow, "id" | "road_code" | "name" | "area">[] }) {
  const [state, formAction, pending] = useActionState(createIncidentAction, initialState);

  if (roads.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-700">
        No active monitored roads are available. An Administrator must activate a road before an incident can be reported.
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <label className="block text-sm font-medium text-slate-800" htmlFor="roadId">
        Monitored road
        <select className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100" defaultValue="" id="roadId" name="roadId" required>
          <option disabled value="">Select an active road</option>
          {roads.map((road) => (
            <option key={road.id} value={road.id}>{road.road_code} · {road.name} · {road.area}</option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium text-slate-800" htmlFor="incidentType">
        Incident type
        <select className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100" defaultValue="" id="incidentType" name="incidentType" required>
          <option disabled value="">Select an incident type</option>
          <option value="accident">Accident</option>
          <option value="vehicle_breakdown">Vehicle Breakdown</option>
          <option value="road_obstruction">Road Obstruction</option>
          <option value="road_closure">Road Closure</option>
          <option value="other_traffic_disruption">Other Traffic Disruption</option>
        </select>
      </label>

      <label className="block text-sm font-medium text-slate-800" htmlFor="description">
        Incident description
        <textarea className="mt-2 min-h-32 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100" id="description" maxLength={2000} name="description" required />
        <span className="mt-1 block text-xs font-normal text-slate-500">Describe the observed disruption. This report does not change the road&apos;s traffic condition.</span>
      </label>

      <label className="block text-sm font-medium text-slate-800" htmlFor="evidence">
        Evidence images (optional)
        <input accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold" id="evidence" multiple name="evidence" type="file" />
        <span className="mt-1 block text-xs font-normal text-slate-500">JPEG, PNG or WebP; up to three images, 5 MB each.</span>
      </label>

      {state.error ? <p className="text-sm font-medium text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900" role="status">
          <p>{state.success}</p>
          {state.incidentId ? <Link className="mt-2 inline-block font-semibold underline" href={`/incidents/${state.incidentId}`}>Open incident details</Link> : null}
        </div>
      ) : null}
      <button className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Saving incident…" : "Report incident"}
      </button>
    </form>
  );
}
