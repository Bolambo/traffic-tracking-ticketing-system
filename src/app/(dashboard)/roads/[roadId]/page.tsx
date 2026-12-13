import Link from "next/link";
import { notFound } from "next/navigation";

import { requireActiveRole } from "@/modules/auth/services/authorization";
import { RoadActivationForm } from "@/modules/roads/components/road-activation-form";
import { RoadForm } from "@/modules/roads/components/road-form";
import { TrafficReportNote } from "@/modules/roads/components/traffic-report-note";
import { FreshnessStatusBadge } from "@/modules/roads/components/freshness-status-badge";
import { getTrafficReportHistoryByRoadId, getRoadById, getRoadConditionById } from "@/modules/roads/queries/road-management";
import { toTrafficReportDisplay } from "@/modules/roads/utils/traffic-report-display";
import { formatObservationAge, formatRoadCondition, formatRoadTimestamp } from "@/modules/roads/utils/road-display";
import { getRoadHistoryPageCount, parseRoadHistoryPage } from "@/modules/roads/utils/road-history-pagination";

export default async function RoadDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ roadId: string }>;
  searchParams?: Promise<{ historyPage?: string }>;
}) {
  await requireActiveRole("administrator");
  const [{ roadId }, search] = await Promise.all([params, searchParams ?? Promise.resolve({ historyPage: undefined })]);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roadId)) notFound();
  const requestedHistoryPage = parseRoadHistoryPage(search.historyPage);

  const [roadResult, statusResult, reportHistoryResult] = await Promise.all([
    getRoadById(roadId),
    getRoadConditionById(roadId),
    getTrafficReportHistoryByRoadId(roadId, requestedHistoryPage),
  ]);

  if (roadResult.state === "error") {
    return <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{roadResult.message}</p>;
  }
  if (!roadResult.data) notFound();

  const road = roadResult.data;
  const historyPage = reportHistoryResult.state === "available" ? reportHistoryResult.data.page : requestedHistoryPage;
  const historyPageCount = reportHistoryResult.state === "available"
    ? getRoadHistoryPageCount(reportHistoryResult.data.totalCount)
    : 0;
  const reportHistory = reportHistoryResult.state === "available"
    ? reportHistoryResult.data.reports.map((report) => toTrafficReportDisplay(report, road))
    : [];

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
            {formatRoadCondition(statusResult.data.current_condition)}
            {statusResult.data.latest_report_at
              ? " · " + formatRoadTimestamp(statusResult.data.latest_report_at) + " · " + formatObservationAge(statusResult.data.latest_report_at, new Date(statusResult.data.evaluated_at))
              : " · No observations submitted"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <FreshnessStatusBadge prefix="Current freshness" status={statusResult.data.freshness_status} />
            {statusResult.data.freshness_status === "unknown" && statusResult.data.latest_report_freshness === "expired" ? (
              <FreshnessStatusBadge prefix="Latest observation" status="expired" />
            ) : null}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {statusResult.data.latest_report_at ? (statusResult.data.is_demo ? "Demo observation" : "Officer-submitted observation") : "No reporting officer yet"}
          </p>
        </section>
      ) : null}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-950">Traffic observation history</h2>
        {reportHistoryResult.state === "error" ? (
          <p className="mt-3 text-sm text-amber-800" role="status">{reportHistoryResult.message}</p>
        ) : reportHistory.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">No traffic observations are available for this road.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {reportHistory.map((report) => (
              <li className="space-y-2 py-4 first:pt-0 last:pb-0" key={report.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{formatRoadCondition(report.condition)} · {report.isDemo ? "Demo observation" : "Officer-submitted"}</p>
                    <time className="mt-1 block text-xs text-slate-600" dateTime={report.submittedAt}>
                      {formatRoadTimestamp(report.submittedAt)} · {formatObservationAge(report.submittedAt, new Date(report.evaluatedAt))}
                    </time>
                  </div>
                  <FreshnessStatusBadge status={report.freshnessStatus} />
                </div>
                <TrafficReportNote description={report.description} />
              </li>
            ))}
          </ul>
        )}
        {reportHistoryResult.state === "available" && historyPageCount > 1 ? (
          <nav aria-label="Traffic observation history pages" className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm">
            {historyPage > 1 ? (
              <Link className="font-semibold text-teal-800 hover:underline" href={`/roads/${roadId}?historyPage=${historyPage - 1}`}>
                Newer observations
              </Link>
            ) : <span />}
            <span className="text-slate-600">Page {historyPage} of {historyPageCount}</span>
            {historyPage < historyPageCount ? (
              <Link className="font-semibold text-teal-800 hover:underline" href={`/roads/${roadId}?historyPage=${historyPage + 1}`}>
                Older observations
              </Link>
            ) : <span />}
          </nav>
        ) : null}
      </section>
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
