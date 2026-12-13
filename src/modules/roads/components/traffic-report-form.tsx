"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { TrafficCondition } from "@/types/database";
import { submitTrafficReportAction, type TrafficReportActionState } from "../actions/traffic-report";

type RoadOption = {
  id: string;
  road_code: string;
  name: string;
  area: string;
};

const conditions: Array<{ value: TrafficCondition; label: string; description: string }> = [
  { value: "free_flowing", label: "Free-flowing", description: "Traffic moves without notable delay." },
  { value: "moderate", label: "Moderate", description: "Traffic is slower, but still moving." },
  { value: "heavy", label: "Heavy", description: "Traffic moves slowly or with substantial delay." },
  { value: "blocked", label: "Blocked", description: "Traffic is stopped or the road is impassable." },
];

const initialState: TrafficReportActionState = {};

export function TrafficReportForm({ roads }: { roads: readonly RoadOption[] }) {
  const [state, formAction, pending] = useActionState(submitTrafficReportAction, initialState);

  if (roads.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
        <h2 className="font-semibold text-slate-900">No active roads are available</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
          Ask an administrator to add or activate a road before submitting an observation. Inactive roads cannot receive new reports.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <label className="block text-sm font-medium text-slate-800">
        Road
        <select
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
          defaultValue=""
          name="roadId"
          required
        >
          <option disabled value="">Choose an active road</option>
          {roads.map((road) => (
            <option key={road.id} value={road.id}>{road.road_code} · {road.name} — {road.area}</option>
          ))}
        </select>
      </label>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-slate-800">Observed traffic condition</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {conditions.map((condition) => (
            <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-700" key={condition.value}>
              <input className="mt-1 accent-teal-800" name="condition" required type="radio" value={condition.value} />
              <span>
                <span className="block text-sm font-semibold text-slate-900">{condition.label}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-600">{condition.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-medium text-slate-800">
        Observation note <span className="font-normal text-slate-500">(optional)</span>
        <textarea
          className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
          maxLength={1000}
          name="description"
          placeholder="Briefly describe what you observed."
          rows={4}
        />
      </label>
      <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
        Submission time and officer identity are recorded by the server. Your browser cannot supply or edit either value. Submitted reports are preserved as operational history.
      </p>
      {state.error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {state.success} <Link className="font-semibold underline" href="/dashboard">View the dashboard</Link>
        </p>
      ) : null}
      <button
        className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Submitting…" : "Submit observation"}
      </button>
    </form>
  );
}
