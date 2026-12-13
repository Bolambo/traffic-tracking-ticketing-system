import Link from "next/link";
import { notFound } from "next/navigation";

import { requireActiveRole } from "@/modules/auth/services/authorization";
import { RoadActivationForm } from "@/modules/roads/components/road-activation-form";
import { RoadForm } from "@/modules/roads/components/road-form";
import { TrafficReportNote } from "@/modules/roads/components/traffic-report-note";
import { getLatestTrafficReportByRoadId, getRoadById, getRoadConditionById } from "@/modules/roads/queries/road-management";
import { toTrafficReportDisplay } from "@/modules/roads/utils/traffic-report-display";
import { formatObservationAge, formatRoadTimestamp } from "@/modules/roads/utils/road-display";

export default async function RoadDetailsPage({
  params,
}: {
  params: Promise<{ roadId: string }>;
}) {
  await requireActiveRole("administrator");
  const { roadId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roadId)) notFound();

  const [roadResult, statusResult, latestReportResult] = await Promise.all([
    getRoadById(roadId),
    getRoadConditionById(roadId),
    getLatestTrafficReportByRoadId(roadId),
  ]);

  if (roadResult.state === "error") {
    return <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{roadResult.message}</p>;
  }
  if (!roadResult.data) notFound();

  const road = roadResult.data;
  const latestReport = latestReportResult.state === "available" && latestReportResult.data
    ? toTrafficReportDisplay(latestReportResult.data, road)
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/roads">← Road management</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Road details</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{road.name}</h1>
        <p className="mt-2 text-sm text-slate-600">{road.road_code} · {road.area}</p>
      </div>
      {statusResult.state === "error" ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="status">{statusResult.message}</p>
      ) : statusResult.data ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-950">Current road condition</h2>
          <p className="mt-2 text-sm text-slate-700">
            {statusResult.data.current_condition.replaceAll("_", " ")}
            {statusResult.data.latest_report_at
              ? " · " + formatRoadTimestamp(statusResult.data.latest_report_at) + " · " + formatObservationAge(statusResult.data.latest_report_at)
              : " · No observations submitted"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {statusResult.data.latest_report_at ? (statusResult.data.is_demo ? "Demo observation" : "Officer-submitted observation") : "No reporting officer yet"}
          </p>
          {latestReportResult.state === "error" ? (
            <p className="mt-3 text-sm text-amber-800" role="status">{latestReportResult.message}</p>
          ) : latestReport ? (
            <TrafficReportNote
              className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700"
              description={latestReport.description}
            />
          ) : null}
        </section>
      ) : null}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-950">Edit road</h2>
          <RoadActivationForm isActive={road.is_active} roadId={road.id} />
        </div>
        <dl className="mb-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
          <div><dt className="text-slate-500">Created</dt><dd className="mt-1 font-medium text-slate-800">{formatRoadTimestamp(road.created_at)}</dd></div>
          <div><dt className="text-slate-500">Last updated</dt><dd className="mt-1 font-medium text-slate-800">{formatRoadTimestamp(road.updated_at)}</dd></div>
        </dl>
        <RoadForm
          road={{
            id: road.id,
            roadCode: road.road_code,
            name: road.name,
            area: road.area,
            description: road.description ?? "",
            roadType: road.road_type ?? "",
            latitude: road.latitude,
            longitude: road.longitude,
          }}
        />
      </section>
    </div>
  );
}
