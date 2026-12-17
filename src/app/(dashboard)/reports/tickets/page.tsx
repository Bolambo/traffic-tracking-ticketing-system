import { requireReportAccess } from "@/modules/reports/services/report-authorization";
import { getReportFilterOptions, getTicketReport } from "@/modules/reports/queries/reports";
import { BreakdownList, ReportFilterForm, ReportPagination, ReportSummaryCards, ReportTable, ReportTrendBars } from "@/modules/reports/components/report-parts";
import type { TicketStatus } from "@/types/database";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
const statuses: { value: TicketStatus; label: string }[] = [{ value: "unpaid", label: "Unpaid" }, { value: "paid", label: "Paid" }, { value: "cancelled", label: "Cancelled" }];
const money = (amount: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(amount);

export default async function TicketReportsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireReportAccess("tickets");
  const params = await searchParams;
  const options = await getReportFilterOptions("tickets");
  const result = await getTicketReport({ from: first(params.from), through: first(params.through), officerId: first(params.officerId), violationId: first(params.violationId), status: first(params.status), search: first(params.search), page: first(params.page) });
  return <div className="space-y-6 pb-10">
    <header className="border-b border-slate-200 pb-6"><p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Reports · Ticketing</p><h1 className="mt-2 text-3xl font-semibold text-slate-950">Ticket reports</h1><p className="mt-2 text-sm text-slate-600">Ticket counts and issued fine snapshots come from saved ticket records. Paid, unpaid and cancelled statuses remain separate.</p></header>
    <ReportFilterForm action="/reports/tickets" fields={[{ name: "from", label: "From date", type: "date", value: result.state === "available" ? result.data.filters.from : first(params.from) }, { name: "through", label: "Through date", type: "date", value: result.state === "available" ? result.data.filters.through : first(params.through) }, { name: "officerId", label: "Issuing officer", type: "select", value: result.state === "available" ? result.data.filters.officerId : first(params.officerId), options: options.filter((item) => item.option_kind === "officer").map((item) => ({ value: item.option_id, label: item.option_label })) }, { name: "violationId", label: "Violation category", type: "select", value: result.state === "available" ? result.data.filters.violationId : first(params.violationId), options: options.filter((item) => item.option_kind === "violation").map((item) => ({ value: item.option_id, label: item.option_label })) }, { name: "status", label: "Ticket status", type: "select", value: result.state === "available" ? result.data.filters.status : first(params.status), options: statuses }, { name: "search", label: "Reference, offender or vehicle", value: result.state === "available" ? result.data.filters.search : first(params.search) }]} />
    {result.state === "error" ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="alert">{result.message}</p> : <>
      <ReportSummaryCards items={[{ label: "Tickets", value: result.data.summary?.total_tickets ?? 0 }, { label: "Unpaid", value: result.data.summary?.unpaid_tickets ?? 0 }, { label: "Paid", value: result.data.summary?.paid_tickets ?? 0 }, { label: "Cancelled", value: result.data.summary?.cancelled_tickets ?? 0 }]} />
      <p className="text-sm text-slate-600">Fines issued from stored ticket snapshots: <strong>{money(result.data.summary?.fines_issued ?? 0)}</strong>. This is not collected revenue.</p>
      <section className="grid gap-5 lg:grid-cols-2"><div className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="mb-4 font-semibold">Violation breakdown</h2><BreakdownList rows={result.data.breakdown.filter((row) => row.group_type === "violation")} /></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="mb-4 font-semibold">Issuing officer breakdown</h2><BreakdownList rows={result.data.breakdown.filter((row) => row.group_type === "officer")} /></div></section>
      <ReportTrendBars rows={result.data.breakdown} title="Tickets issued by day" metric="count" emptyMessage="No ticket trends match this period." />
      <ReportTable columns={[{ key: "group_label", label: "Date" }, { key: "record_count", label: "Tickets" }, { key: "amount", label: "Fine snapshots", format: "money" }]} rows={result.data.breakdown.filter((row) => row.group_type === "day")} emptyMessage="No ticket trends match this period." />
      <ReportTable columns={[{ key: "ticket_reference", label: "Ticket" }, { key: "offender_name", label: "Offender" }, { key: "vehicle_registration_number", label: "Vehicle" }, { key: "violation_name_snapshot", label: "Violation snapshot" }, { key: "fine_amount_snapshot", label: "Fine snapshot", format: "money" }, { key: "issuing_officer_name", label: "Issuing officer" }, { key: "issued_at", label: "Issued", format: "date" }, { key: "status", label: "Status", format: "status" }]} rows={result.data.rows} emptyMessage="No saved tickets match these filters." />
      <ReportPagination pathname="/reports/tickets" page={result.data.page} pageCount={result.data.pageCount} filters={result.data.filters} />
    </>}
  </div>;
}
