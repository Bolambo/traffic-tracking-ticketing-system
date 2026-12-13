"use client";

import { useActionState } from "react";

import type { RoadInput } from "../types/road";
import type { RoadActionState } from "../actions/road-management";
import { createRoadAction, updateRoadAction } from "../actions/road-management";

const initialState: RoadActionState = {};

export function RoadForm({ road }: { road?: RoadInput & { id: string } }) {
  const action = road ? updateRoadAction : createRoadAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {road ? <input name="roadId" type="hidden" value={road.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-800">
          Road identifier
          <input
            autoCapitalize="characters"
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            defaultValue={road?.roadCode ?? ""}
            maxLength={24}
            minLength={2}
            name="roadCode"
            placeholder="OGUI-01"
            required
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">Unique; letters, numbers, hyphens or underscores.</span>
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Road name
          <input
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            defaultValue={road?.name ?? ""}
            maxLength={120}
            minLength={2}
            name="name"
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Area or location
          <input
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            defaultValue={road?.area ?? ""}
            maxLength={120}
            minLength={2}
            name="area"
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Road type <span className="font-normal text-slate-500">(optional)</span>
          <input
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            defaultValue={road?.roadType ?? ""}
            maxLength={60}
            minLength={2}
            name="roadType"
            placeholder="For example, arterial or local"
          />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-800">
          Latitude
          <input
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            defaultValue={road?.latitude}
            inputMode="decimal"
            max="90"
            min="-90"
            name="latitude"
            placeholder="Enter validated latitude"
            required
            step="0.000001"
            type="number"
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">Between −90 and 90; at most 6 decimal places.</span>
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Longitude
          <input
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            defaultValue={road?.longitude}
            inputMode="decimal"
            max="180"
            min="-180"
            name="longitude"
            placeholder="Enter validated longitude"
            required
            step="0.000001"
            type="number"
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">Between −180 and 180; at most 6 decimal places.</span>
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-800">
        Description <span className="font-normal text-slate-500">(optional)</span>
        <textarea
          className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
          defaultValue={road?.description ?? ""}
          maxLength={1000}
          name="description"
          rows={3}
        />
      </label>
      <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
        Coordinates are stored exactly to six decimal places. Use coordinates verified for this road; no sample locations are added automatically.
      </p>
      {state.error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state.error}</p> : null}
      {state.success ? <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{state.success}</p> : null}
      <button
        className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Saving…" : road ? "Save changes" : "Create road"}
      </button>
    </form>
  );
}
