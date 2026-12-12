import type { DashboardOverview, DashboardQueryResult } from "../types/dashboard";
import { DashboardMetricCard } from "./dashboard-metric-card";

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

const summaryMetrics = [
  { key: "monitoredRoads", label: "Total monitored roads", accent: "blue" },
  { key: "freeFlowingRoads", label: "Free-flowing", accent: "green" },
  { key: "moderateRoads", label: "Moderate", accent: "amber" },
  { key: "heavyRoads", label: "Heavy", accent: "orange" },
  { key: "blockedRoads", label: "Blocked", accent: "red" },
  { key: "expiredOrUnknownRoads", label: "Expired or unknown", accent: "slate" },
  { key: "activeIncidents", label: "Active incidents", accent: "red" },
] as const;

export function DashboardScreen({ overview }: { overview: DashboardOverview }) {
  return (
    <div className="space-y-8 pb-10">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Operations overview</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Traffic monitoring</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Road conditions are based on valid officer-submitted observations. No operational totals are shown until their records are available.
          </p>
        </div>
        <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
          Enugu, Enugu State
        </p>
      </header>

      <section aria-label="Traffic and incident summary" className="space-y-4">
        <SectionHeading eyebrow="At a glance" title="Current network summary" detail="Unavailable data is kept separate from a verified count of zero." />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryMetrics.map(({ key, label, accent }) => (
            <DashboardMetricCard accent={accent} key={key} label={label} result={overview.metrics[key]} />
          ))}
        </div>
      </section>

      <section aria-labelledby="traffic-monitoring-heading" className="space-y-4">
        <SectionHeading
          eyebrow="Traffic monitoring"
          title="Road conditions and map"
          detail="The map area is reserved for approved Phase 4 location and map integration."
        />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)]">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 id="traffic-monitoring-heading" className="font-semibold text-slate-950">Traffic map</h3>
                <p className="mt-1 text-xs text-slate-500">No road markers are available yet.</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Map unavailable</span>
            </div>
            <div className="mt-4 flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center sm:min-h-80">
              <svg aria-hidden="true" className="size-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 18 3 21V6l6-3m0 15 6 3m-6-3V3m6 18 6-3V3l-6 3m0 15V6m0 0L9 3" />
              </svg>
              <p className="mt-3 text-sm font-semibold text-slate-800">Location data is not available yet</p>
              <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">
                This reserved map area will show saved roads and their reported conditions when those records and map integration are introduced.
              </p>
            </div>
            <div className="mt-4">
              <ConditionLegend />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-950">Road-condition list</h3>
                <p className="mt-1 text-xs text-slate-500">Latest valid report per road</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Unavailable</span>
            </div>
            <div className="mt-4">
              <UnavailableState result={overview.roadConditions} title="Road records are not available yet" />
            </div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-medium text-slate-500">Latest traffic report</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-800">
                  {overview.latestTrafficReport.state === "available" ? overview.latestTrafficReport.data : "Unavailable"}
                </dd>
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
          <UnavailableState result={overview.activeIncidentSummary} title="Incident records are not available yet" />
        </div>
      </section>

      <section aria-label="Ticketing and payment summary" className="space-y-4">
        <SectionHeading eyebrow="Enforcement and finance" title="Ticketing summary" detail="Ticket totals and collections will only appear from stored records." />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardMetricCard label="Total tickets" result={overview.metrics.totalTickets} />
          <DashboardMetricCard label="Paid tickets" result={overview.metrics.paidTickets} />
          <DashboardMetricCard label="Unpaid tickets" result={overview.metrics.unpaidTickets} />
          <DashboardMetricCard label="Fines collected" result={overview.metrics.finesCollected} />
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h3 className="font-semibold text-slate-950">Recent tickets</h3>
            <div className="mt-4"><UnavailableState result={overview.recentTickets} title="Ticket records are not available yet" /></div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h3 className="font-semibold text-slate-950">Recent payments</h3>
            <div className="mt-4"><UnavailableState result={overview.recentPayments} title="Payment records are not available yet" /></div>
          </section>
        </div>
      </section>

      <section aria-label="Recent activity" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <SectionHeading eyebrow="Operational updates" title="Recent activity" detail="Recent observations and system updates will appear here when stored records are available." />
        <div className="mt-4">
          <UnavailableState result={overview.recentActivity} title="No activity data is available yet" />
        </div>
      </section>
    </div>
  );
}
