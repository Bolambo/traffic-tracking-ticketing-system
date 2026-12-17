import type { DashboardQueryResult } from "../types/dashboard";
import { formatDashboardMetric, getDashboardMetricMessage } from "../utils/metric-display";

export function DashboardMetricCard({
  label,
  result,
  accent = "slate",
}: {
  label: string;
  result: DashboardQueryResult<number | string>;
  accent?: "slate" | "green" | "amber" | "orange" | "red" | "blue";
}) {
  const accentStyles = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-800",
    amber: "bg-amber-100 text-amber-900",
    orange: "bg-orange-100 text-orange-900",
    red: "bg-red-100 text-red-900",
    blue: "bg-blue-100 text-blue-900",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-sm font-medium leading-5 text-slate-600">{label}</h2>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${accentStyles[accent]}`}>
          {result.state === "available" ? (typeof result.data === "number" ? "Count available" : "Value available") : "Unavailable"}
        </span>
      </div>
      <p className="mt-5 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
        {formatDashboardMetric(result)}
      </p>
      <p className="mt-2 min-h-10 text-xs leading-5 text-slate-500">
        {getDashboardMetricMessage(result)}
      </p>
    </article>
  );
}
