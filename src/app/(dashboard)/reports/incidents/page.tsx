import { requireReportAccess } from "@/modules/reports/services/report-authorization";
import { getIncidentReport, getReportFilterOptions } from "@/modules/reports/queries/reports";
import { ReportFilterForm, ReportPagination, ReportSummaryCards, ReportTable } from "@/modules/reports/components/report-parts";
import type { TrafficIncidentStatus, TrafficIncidentType } from "@/types/database";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
const statuses: { value: TrafficIncidentStatus; label: string }[] = [{ value: "active", label: "Active" }, { value: "resolved", label: "Resolved" }];
const types: { value: TrafficIncidentType; label: string }[] = [
  { value: "accident", label: "Accident" }, { value: "vehicle_breakdown", label: "Vehicle breakdown" },
  { value: "road_obstruction", label: "Road obstruction" }, { value: "road_closure", label: "Road closure" },
  { value: "other_traffic_disruption", label: "Other traffic disruption" },
];

export default async function IncidentReportsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireReportAccess("incidents");
  const params = await searchParams;
  const options = await getReportFilterOptions("incidents");
  const result = await getIncidentReport({ from: first(params.from), through: first(params.through), roadId: first(params.roadId), officerId: first(params.officerId), type: first(params.type), status: first(params.status), page: first(params.page) });
  return <div className="space-y-6 pb-10">
    <header className="border-b border-slate-200 pb-6"><p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Reports · Incidents</p><h1 className="mt-2 text-3xl font-semibold text-slate-950">Incident reports</h1><p className="mt-2 text-sm text-slate-600">Saved incidents and resolution history. Traffic Officers see only incidents permitted by the existing ownership policy.</p></header>
    <ReportFilterForm action="/reports/incidents" fields={[{ name: "from", label: "From date", type: "date", value: result.state === "available" ? result.data.filters.from : first(params.from) }, { name: "through", label: "Through date", type: "date", value: result.state === "available" ? result.data.filters.through : first(params.through) }, { name: "roadId", label: "Road", type: "select", value: result.state === "available" ? result.data.filters.roadId : first(params.roadId), options: options.filter((item) => item.option_kind === "road").map((item) => ({ value: item.option_id, label: item.option_label })) }, { name: "officerId", label: "Reporting officer", type: "select", value: result.state === "available" ? result.data.filters.officerId : first(params.officerId), options: options.filter((item) => item.option_kind === "officer").map((item) => ({ value: item.option_id, label: item.option_label })) }, { name: "type", label: "Incident type", type: "select", value: result.state === "available" ? result.data.filters.type : first(params.type), options: types }, { name: "status", label: "Status", type: "select", value: result.state === "available" ? result.data.filters.status : first(params.status), options: statuses }]} />
    {result.state === "error" ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="alert">{result.message}</p> : <>
      <ReportSummaryCards items={[{ label: "Matching incidents", value: result.data.summary?.total_incidents ?? 0 }, { label: "Active", value: result.data.summary?.active_incidents ?? 0 }, { label: "Resolved", value: result.data.summary?.resolved_incidents ?? 0 }]} />
      <ReportTable columns={[{ key: "incident_type", label: "Type" }, { key: "road_code", label: "Road" }, { key: "road_name", label: "Location" }, { key: "description", label: "Description" }, { key: "reporting_officer_name", label: "Reporting officer" }, { key: "reported_at", label: "Reported", format: "date" }, { key: "status", label: "Status", format: "status" }, { key: "resolved_at", label: "Resolved", format: "date" }, { key: "resolved_by_name", label: "Resolved by" }, { key: "resolution_notes", label: "Resolution notes" }]} rows={result.data.rows} emptyMessage="No saved incidents match these filters." />
      <ReportPagination pathname="/reports/incidents" page={result.data.page} pageCount={result.data.pageCount} filters={result.data.filters} />
    </>}
  </div>;
}
