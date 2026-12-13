"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { RoadConditionStatusRow } from "@/types/database";
import { formatObservationAge, formatRoadCondition, formatRoadTimestamp } from "../utils/road-display";
import { FreshnessStatusBadge } from "./freshness-status-badge";
import { RoadActivationForm } from "./road-activation-form";
import { RoadsMap } from "./roads-map";

export function RoadDirectory({ roads }: { roads: readonly RoadConditionStatusRow[] }) {
  const [search, setSearch] = useState("");
  const filteredRoads = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return roads;

    return roads.filter((road) =>
      [road.road_code, road.name, road.area, road.road_type ?? ""]
        .some((value) => value.toLocaleLowerCase().includes(query)),
    );
  }, [roads, search]);

  const mapPoints = filteredRoads.map((road) => ({
    id: road.id,
    roadCode: road.road_code,
    name: road.name,
    area: road.area,
    latitude: road.latitude,
    longitude: road.longitude,
    isActive: road.is_active,
    condition: road.current_condition,
    latestReportAt: road.latest_report_at,
    isDemo: road.is_demo,
    freshnessStatus: road.freshness_status,
    latestReportFreshness: road.latest_report_freshness,
    evaluatedAt: road.evaluated_at,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <label className="block w-full max-w-xl text-sm font-medium text-slate-800">
          Search roads
          <input
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Identifier, road name, area or type"
            type="search"
            value={search}
          />
        </label>
        <p className="text-sm text-slate-600" aria-live="polite">
          Showing {filteredRoads.length} of {roads.length} roads
        </p>
      </div>

      <section aria-label="Saved road locations" className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-950">Saved road locations</h2>
        <RoadsMap
          emptyDescription={roads.length ? "No saved road matches the current search." : undefined}
          emptyTitle={roads.length ? "No matching location" : undefined}
          points={mapPoints}
        />
      </section>

      {filteredRoads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <h2 className="font-semibold text-slate-900">{roads.length ? "No roads match that search" : "No roads have been added"}</h2>
          <p className="mt-2 text-sm text-slate-600">
            {roads.length
              ? "Try a different identifier, road name, area or type."
              : "Create a road using coordinates validated by your team. No roads or traffic conditions are fabricated."}
          </p>
        </div>
      ) : (
        <section aria-label="Road records" className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-950">Road records</h2>
          {filteredRoads.map((road) => (
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={road.id}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{road.road_code}</span>
                    <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (road.is_active ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-800")}>
                      {road.is_active ? "Active" : "Inactive"}
                    </span>
                    <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900">
                      {formatRoadCondition(road.current_condition)}
                    </span>
                    <FreshnessStatusBadge status={road.freshness_status} />
                    {road.freshness_status === "unknown" && road.latest_report_freshness === "expired" ? (
                      <FreshnessStatusBadge prefix="Latest observation" status="expired" />
                    ) : null}
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-slate-950">{road.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">{road.area}{road.road_type ? " · " + road.road_type : ""}</p>
                  {road.description ? <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{road.description}</p> : null}
                  <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2 xl:grid-cols-4">
                    <div><dt className="text-slate-500">Latitude</dt><dd className="mt-1 font-medium text-slate-800">{road.latitude.toFixed(6)}</dd></div>
                    <div><dt className="text-slate-500">Longitude</dt><dd className="mt-1 font-medium text-slate-800">{road.longitude.toFixed(6)}</dd></div>
                    <div><dt className="text-slate-500">Latest report</dt><dd className="mt-1 font-medium text-slate-800">{formatRoadTimestamp(road.latest_report_at)} · {formatObservationAge(road.latest_report_at, new Date(road.evaluated_at))}</dd></div>
                    <div><dt className="text-slate-500">Report source</dt><dd className="mt-1 font-medium text-slate-800">{road.latest_report_at ? (road.is_demo ? "Demo" : "Officer-submitted") : "No report"}</dd></div>
                  </dl>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col">
                  <Link className="rounded-lg border border-slate-300 px-3 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50" href={"/roads/" + road.id}>
                    Road details
                  </Link>
                  <RoadActivationForm isActive={road.is_active} roadId={road.id} />
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
