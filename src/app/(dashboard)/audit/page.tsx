import { requireReportAccess } from "@/modules/reports/services/report-authorization";
import { getAuditReport, getReportFilterOptions } from "@/modules/reports/queries/reports";
import { ReportFilterForm, ReportPagination, ReportTable } from "@/modules/reports/components/report-parts";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export default async function AuditPage({ searchParams }: { searchParams: SearchParams }) {
  await requireReportAccess("audit");
  const params = await searchParams;
  const options = await getReportFilterOptions("audit");
  const result = await getAuditReport({ from: first(params.from), through: first(params.through), actorId: first(params.actorId), action: first(params.action), entityType: first(params.entityType), entityId: first(params.entityId), search: first(params.search), page: first(params.page) });
  return <div className="space-y-6 pb-10">
    <header className="border-b border-slate-200 pb-6"><p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Administrator · Audit</p><h1 className="mt-2 text-3xl font-semibold text-slate-950">Activity history</h1><p className="mt-2 max-w-3xl text-sm text-slate-600">Append-only events identify the actor, operation, record and time. Private personal field values and credentials are omitted from the new event context.</p></header>
    <ReportFilterForm action="/audit" fields={[{ name: "from", label: "From date", type: "date", value: result.state === "available" ? result.data.filters.from : first(params.from) }, { name: "through", label: "Through date", type: "date", value: result.state === "available" ? result.data.filters.through : first(params.through) }, { name: "actorId", label: "Actor", type: "select", value: result.state === "available" ? result.data.filters.actorId : first(params.actorId), options: options.filter((item) => item.option_kind === "actor").map((item) => ({ value: item.option_id, label: item.option_label })) }, { name: "action", label: "Event type", value: result.state === "available" ? result.data.filters.action : first(params.action), placeholder: "e.g. ticket_issued" }, { name: "entityType", label: "Affected record type", value: result.state === "available" ? result.data.filters.entityType : first(params.entityType) }, { name: "entityId", label: "Affected record ID", value: result.state === "available" ? result.data.filters.entityId : first(params.entityId) }, { name: "search", label: "Search actor, event or context", value: result.state === "available" ? result.data.filters.search : first(params.search) }]} />
    {result.state === "error" ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="alert">{result.message}</p> : <>
      <p className="text-sm text-slate-600">{result.data.totalCount} saved events match these database filters.</p>
      <ReportTable columns={[{ key: "occurred_at", label: "Time", format: "date" }, { key: "actor_name", label: "Actor" }, { key: "actor_role", label: "Role" }, { key: "action", label: "Event" }, { key: "entity_type", label: "Record type" }, { key: "entity_id", label: "Record ID" }, { key: "details", label: "Context", format: "json" }]} rows={result.data.rows} emptyMessage="No audit events match these filters." />
      <ReportPagination pathname="/audit" page={result.data.page} pageCount={result.data.pageCount} filters={result.data.filters} />
    </>}
  </div>;
}
