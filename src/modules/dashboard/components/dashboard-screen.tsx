import type { DashboardOverview, DashboardQueryResult } from "../types/dashboard";
import Link from "next/link";
import { DashboardMetricCard } from "./dashboard-metric-card";
import { RoadsMap } from "@/modules/roads/components/roads-map";
import { TrafficReportNote } from "@/modules/roads/components/traffic-report-note";
import { FreshnessStatusBadge } from "@/modules/roads/components/freshness-status-badge";
import { TrafficFreshnessRefresh } from "./traffic-freshness-refresh";
import { formatObservationAge, formatRoadCondition, formatRoadTimestamp } from "@/modules/roads/utils/road-display";
import { getIncidentTypeLabel } from "@/modules/incidents/utils/incident-display";
import { TicketCardList } from "@/modules/tickets/components/ticket-card-list";
import { PaymentCardList } from "@/modules/payments/components/payment-card-list";

function SectionHeading({ eyebrow, title, detail }: { eyebrow: string; title: string; detail?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-800">{eyebrow}</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-950 sm:text-xl">{title}</h2>
      </div>
      {detail ? <p className="max-w-xl text-sm text-slate-500">{detail}</p> : null}
    </div>
  );
}

function UnavailableState({ result, title }: { result: DashboardQueryResult<unknown>; title: string }) {
  const message = result.state === "available" ? "Records are available." : result.message;

  return (
    <div className="flex min-h-32 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-6 text-center">
      <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
        {result.state === "error" ? "Data unavailable" : "Not available yet"}
      </span>
      <p className="mt-3 text-sm font-medium text-slate-800">{title}</p>
      <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">{message}</p>
    </div>
  );
}

function ConditionLegend() {
  const conditions = [
    { label: "Free-flowing", style: "bg-emerald-100 text-emerald-900" },
    { label: "Moderate", style: "bg-amber-100 text-amber-950" },
    { label: "Heavy", style: "bg-orange-100 text-orange-950" },
    { label: "Blocked", style: "bg-red-100 text-red-900" },
    { label: "Unknown", style: "bg-slate-200 text-slate-800" },
  ];

  return (
    <div aria-label="Traffic condition legend" className="flex flex-wrap gap-2">
      {conditions.map((condition) => (
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${condition.style}`} key={condition.label}>
          {condition.label}
        </span>
      ))}
    </div>
  );
}

function RoadConditionList({ result }: { result: DashboardOverview["roadConditions"] }) {
  if (result.state === "error" || result.state === "unavailable") {
    return <UnavailableState result={result} title="Road conditions could not be loaded" />;
  }

  if (result.data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
        <p className="font-semibold text-slate-800">No active roads are monitored yet</p>
        <p className="mt-2 text-sm text-slate-600">Saved roads will appear here after an administrator adds them.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {result.data.map((road) => (
        <li className="rounded-xl border border-slate-200 bg-white p-4" key={road.id}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500">{road.road_code} · {road.area}</p>
              <h3 className="mt-1 truncate text-sm font-semibold text-slate-950">{road.name}</h3>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
              {formatRoadCondition(road.current_condition)}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <FreshnessStatusBadge prefix="Current freshness" status={road.freshness_status} />
            {road.freshness_status === "unknown" && road.latest_report_freshness === "expired" ? (
              <FreshnessStatusBadge prefix="Latest observation" status="expired" />
            ) : null}
          </div>
          <div className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-slate-600">
            <span>{road.latest_report_at ? formatRoadTimestamp(road.latest_report_at) + " · " + formatObservationAge(road.latest_report_at, new Date(road.evaluated_at)) : "No observation submitted"}</span>
            <span>{road.latest_report_at ? (road.is_demo ? "Demo observation" : "Officer-submitted") : "Source unavailable"}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function RecentTrafficActivity({ result }: { result: DashboardOverview["recentActivity"] }) {
  if (result.state !== "available") {
    return <UnavailableState result={result} title="Recent observations could not be loaded" />;
  }

  if (result.data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
        <p className="font-semibold text-slate-800">No traffic observations have been submitted</p>
        <p className="mt-2 text-sm text-slate-600">The activity feed will reflect saved officer reports.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-200">
      {result.data.map((activity) => (
        <li className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between" key={activity.id}>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {formatRoadCondition(activity.condition)} on {activity.roadName}
            </p>
            <p className="mt-1 text-xs text-slate-500">{activity.roadCode} · {activity.isDemo ? "Demo observation" : "Officer-submitted"}</p>
            <div className="mt-2"><FreshnessStatusBadge status={activity.freshnessStatus} /></div>
            <TrafficReportNote description={activity.description} />
          </div>
          <time className="text-xs text-slate-600" dateTime={activity.submittedAt}>
            {formatRoadTimestamp(activity.submittedAt)} · {formatObservationAge(activity.submittedAt, new Date(activity.evaluatedAt))}
          </time>
        </li>
      ))}
    </ul>
  );
}

function ActiveIncidentSummary({ result }: { result: DashboardOverview["activeIncidentSummary"] }) {
  if (result.state !== "available") {
    return <UnavailableState result={result} title="Active incident summary could not be loaded" />;
  }

  if (result.data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center">
        <p className="font-semibold text-slate-800">No active incidents</p>
        <p className="mt-2 text-sm text-slate-600">New officer or administrator reports will appear here.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-200">
      {result.data.map((incident) => (
        <li className="py-4 first:pt-0 last:pb-0" key={incident.id}>
          <p className="text-sm font-semibold text-slate-900">{getIncidentTypeLabel(incident.incident_type)} · {incident.road_code} · {incident.road_name}</p>
          <p className="mt-1 line-clamp-2 text-sm text-slate-700">{incident.description}</p>
          <p className="mt-2 text-xs text-slate-500">Reported by {incident.reporting_officer_name} · {formatRoadTimestamp(incident.reported_at)}</p>
          <Link className="mt-2 inline-block text-xs font-semibold text-teal-800 hover:underline" href={`/incidents/${incident.id}`}>View incident</Link>
        </li>
      ))}
    </ul>
  );
}

const summaryMetrics = [
  { key: "monitoredRoads", label: "Total monitored roads", accent: "blue" },
  { key: "freeFlowingRoads", label: "Free-flowing", accent: "green" },
  { key: "moderateRoads", label: "Moderate", accent: "amber" },
  { key: "heavyRoads", label: "Heavy", accent: "orange" },
  { key: "blockedRoads", label: "Blocked", accent: "red" },
  { key: "expiredOrUnknownRoads", label: "Unknown roads", accent: "slate" },
  { key: "activeIncidents", label: "Active incidents", accent: "red" },
] as const;

export function DashboardScreen({ overview }: { overview: DashboardOverview }) {
  const refreshRoads = overview.roadConditions.state === "available" ? overview.roadConditions.data : [];

  return (
    <div className="space-y-8 pb-10">
      <TrafficFreshnessRefresh roads={refreshRoads} />
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Operations overview</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Traffic monitoring</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Current road conditions follow the latest saved officer observation for each active road. Roads without observations are shown as Unknown.
          </p>
        </div>
        <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
          Enugu, Enugu State
        </p>
      </header>

      <section aria-label="Traffic and incident summary" className="space-y-4">
        <SectionHeading eyebrow="At a glance" title="Current network summary" detail="Unavailable data is kept separate from a verified count of zero." />
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
          {summaryMetrics.map(({ key, label, accent }) => (
            <DashboardMetricCard accent={accent} key={key} label={label} result={overview.metrics[key]} />
          ))}
        </div>
      </section>

      <section aria-labelledby="traffic-monitoring-heading" className="space-y-4">
        <SectionHeading
          eyebrow="Traffic monitoring"
          title="Road conditions and map"
          detail="Conditions reflect the most recent submitted report for each active road."
        />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)]">
          <section aria-labelledby="traffic-monitoring-heading" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div>
              <h3 id="traffic-monitoring-heading" className="font-semibold text-slate-950">Traffic map</h3>
              <p className="mt-1 text-xs text-slate-500">Markers use coordinates saved for active roads.</p>
            </div>
            {overview.roadConditions.state === "available" ? (
              <RoadsMap
                emptyDescription="An administrator must save and activate roads before their locations appear here."
                emptyTitle="No active road locations"
                points={overview.roadConditions.data.map((road) => ({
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
                }))}
              />
            ) : (
              <UnavailableState result={overview.roadConditions} title="Saved locations are unavailable" />
            )}
            <ConditionLegend />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-950">Road-condition list</h3>
                <p className="mt-1 text-xs text-slate-500">Latest report and observation source</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {overview.roadConditions.state === "available" ? overview.roadConditions.data.length + " roads" : "Unavailable"}
              </span>
            </div>
            <div className="mt-4 max-h-[33rem] space-y-3 overflow-y-auto pr-1">
              <RoadConditionList result={overview.roadConditions} />
            </div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-medium text-slate-500">Latest traffic report</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-800">
                  {overview.latestTrafficReport.state === "available" ? overview.latestTrafficReport.data : "Unavailable"}
                </dd>
                {overview.recentActivity.state === "available" && overview.recentActivity.data[0] ? (
                  <div className="mt-2"><FreshnessStatusBadge status={overview.recentActivity.data[0].freshnessStatus} /></div>
                ) : null}
                <TrafficReportNote
                  description={overview.latestTrafficReportDescription.state === "available"
                    ? overview.latestTrafficReportDescription.data
                    : null}
                />
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-medium text-slate-500">Last data update</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-800">
                  {overview.lastDataUpdate.state === "available" ? overview.lastDataUpdate.data : "Unavailable"}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </section>

      <section aria-label="Incident summary" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <SectionHeading eyebrow="Incident watch" title="Active incidents" />
        <div className="mt-4">
          <ActiveIncidentSummary result={overview.activeIncidentSummary} />
        </div>
      </section>

      <section aria-label="Ticketing and payment summary" className="space-y-4">
        <SectionHeading eyebrow="Enforcement and finance" title="Ticketing summary" detail="Ticket status and payment totals come from saved records. Detailed financial reports follow in Phase 9." />
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
          <DashboardMetricCard label="Total tickets" result={overview.metrics.totalTickets} />
          <DashboardMetricCard label="Paid tickets" result={overview.metrics.paidTickets} />
          <DashboardMetricCard label="Unpaid tickets" result={overview.metrics.unpaidTickets} />
          <DashboardMetricCard label="Fines collected" result={overview.metrics.finesCollected} />
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3"><h3 className="font-semibold text-slate-950">Recent tickets</h3><Link className="text-sm font-semibold text-teal-800 hover:underline" href="/tickets">View all</Link></div>
            <div className="mt-4">{overview.recentTickets.state === "available" ? <TicketCardList tickets={overview.recentTickets.data} emptyTitle="No tickets issued yet" emptyDescription="Issued tickets will appear here." /> : <UnavailableState result={overview.recentTickets} title="Recent tickets could not be loaded" />}</div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3"><h3 className="font-semibold text-slate-950">Recent payments</h3><Link className="text-sm font-semibold text-teal-800 hover:underline" href="/payments">View history</Link></div>
            <div className="mt-4">{overview.recentPayments.state === "available" ? <PaymentCardList payments={overview.recentPayments.data} /> : <UnavailableState result={overview.recentPayments} title="Payment records are unavailable to this role" />}</div>
          </section>
        </div>
      </section>

      <section aria-label="Recent activity" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <SectionHeading eyebrow="Operational updates" title="Recent activity" detail="Recent observations and system updates will appear here when stored records are available." />
        <div className="mt-4">
            <RecentTrafficActivity result={overview.recentActivity} />
        </div>
      </section>
    </div>
  );
}
