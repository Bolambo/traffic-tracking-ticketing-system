import Link from "next/link";
import { formatLagosDate } from "@/lib/format-lagos-date";

export type ReportField = { name: string; label: string; type?: "date" | "text" | "select"; value?: string; options?: readonly { value: string; label: string }[]; placeholder?: string };

export function ReportFilterForm({ action, fields }: { action: string; fields: readonly ReportField[] }) {
  return <form action={action} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
    {fields.map((field) => <label className="grid gap-1 text-xs font-semibold text-slate-700" key={field.name}>
      {field.label}
      {field.type === "select" ? <select className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" name={field.name} defaultValue={field.value ?? ""}>
        <option value="">All</option>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select> : <input className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" name={field.name} type={field.type ?? "text"} defaultValue={field.value ?? ""} placeholder={field.placeholder} />}
    </label>)}
    <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-4">
      <button className="rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white" type="submit">Apply filters</button>
      <Link className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700" href={action}>Clear</Link>
    </div>
  </form>;
}

export function ReportSummaryCards({ items }: { items: readonly { label: string; value: string | number }[] }) {
  return <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{items.map((item) => <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" key={item.label}>
    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.label}</dt><dd className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">{item.value}</dd>
  </div>)}</dl>;
}

export function ReportTable({ columns, rows, emptyMessage }: {
  columns: readonly { key: string; label: string; format?: "date" | "money" | "status" | "json" }[];
  rows: readonly object[];
  emptyMessage: string;
}) {
  if (!rows.length) return <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600">{emptyMessage}</div>;
  const renderValue = (key: string, value: unknown, format?: "date" | "money" | "status" | "json") => {
    if (value === null || value === undefined || value === "") return "—";
    if (format === "date" && typeof value === "string") return formatLagosDate(value);
    if (format === "money") return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(Number(value));
    if (format === "status" || key.endsWith("_status")) return String(value).replaceAll("_", " ");
    if (format === "json") return <pre className="max-w-sm whitespace-pre-wrap break-words text-xs">{JSON.stringify(value, null, 2)}</pre>;
    return String(value).replaceAll("_", " ");
  };
  return <div aria-label="Scrollable report results" className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm" role="region" tabIndex={0}><table className="min-w-full divide-y divide-slate-200 text-left text-sm">
    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600"><tr>{columns.map((column) => <th className="px-4 py-3 font-semibold" key={column.key}>{column.label}</th>)}</tr></thead>
    <tbody className="divide-y divide-slate-100">{rows.map((item, index) => { const row = item as Record<string, unknown>; return <tr className="align-top" key={String(row.id ?? `${index}`)}>{columns.map((column) => {
      const value = column.key === "ticket_reference" && typeof row.id === "string"
        ? <Link className="font-semibold text-teal-800 hover:underline" href={`/tickets/${row.id}`}>{String(row[column.key] ?? "—")}</Link>
        : column.key === "payment_reference" && typeof row.id === "string"
          ? <Link className="font-semibold text-teal-800 hover:underline" href={`/payments/${row.id}`}>{String(row[column.key] ?? "—")}</Link>
          : column.key === "receipt_reference" && typeof row.id === "string"
            ? <Link className="font-semibold text-teal-800 hover:underline" href={`/payments/${row.id}/receipt`}>{String(row[column.key] ?? "—")}</Link>
            : column.key === "incident_type" && typeof row.id === "string"
              ? <Link className="font-semibold capitalize text-teal-800 hover:underline" href={`/incidents/${row.id}`}>{String(row[column.key] ?? "—").replaceAll("_", " ")}</Link>
              : renderValue(column.key, row[column.key], column.format);
      return <td className="max-w-sm px-4 py-3 text-slate-700" key={column.key}>{value}</td>;
    })}</tr>; })}</tbody>
  </table></div>;
}

export function ReportPagination({ pathname, page, pageCount, filters }: { pathname: string; page: number; pageCount: number; filters: Record<string, string> }) {
  if (pageCount <= 1) return null;
  const href = (target: number) => { const query = new URLSearchParams(); for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value); query.set("page", String(target)); return `${pathname}?${query}`; };
  return <nav aria-label="Report pages" className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
    <span>Page {page} of {pageCount}</span><div className="flex gap-2">
      {page > 1 ? <Link className="rounded-lg border border-slate-300 px-3 py-2" href={href(page - 1)}>Previous</Link> : null}
      {page < pageCount ? <Link className="rounded-lg border border-slate-300 px-3 py-2" href={href(page + 1)}>Next</Link> : null}
    </div>
  </nav>;
}

export function BreakdownList({ rows }: { rows: readonly { group_type: string; group_label: string; period_date: string | null; record_count: number; amount: number }[] }) {
  const items = rows.filter((row) => row.group_type !== "day").slice(0, 8);
  if (!items.length) return <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">No saved records match this breakdown.</p>;
  const maximum = Math.max(1, ...items.map((item) => item.record_count));
  return <ul className="space-y-3">{items.map((item) => <li key={`${item.group_type}:${item.group_label}`}>
    <div className="flex justify-between gap-3 text-sm"><span className="truncate font-medium text-slate-800">{item.group_label}</span><span className="tabular-nums text-slate-600">{item.record_count}</span></div>
    <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-teal-700" style={{ width: `${Math.max(3, item.record_count / maximum * 100)}%` }} /></div>
  </li>)}</ul>;
}

export function ReportTrendBars({ rows, title, metric, emptyMessage }: {
  rows: readonly { group_type: string; group_label: string; period_date: string | null; record_count: number; amount: number }[];
  title: string;
  metric: "count" | "amount";
  emptyMessage: string;
}) {
  const days = [...rows]
    .filter((row) => row.group_type === "day" && row.period_date)
    .sort((left, right) => (left.period_date ?? "").localeCompare(right.period_date ?? ""))
    .slice(-30);
  if (!days.length) return <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">{emptyMessage}</p>;

  const valueFor = (row: (typeof days)[number]) => metric === "count" ? row.record_count : Number(row.amount);
  const maximum = Math.max(0, ...days.map(valueFor));
  const formatValue = (value: number) => metric === "amount"
    ? new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value)
    : new Intl.NumberFormat("en-NG").format(value);

  return <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <figcaption className="mb-4 text-sm font-semibold text-slate-800">{title} (latest {days.length} recorded dates)</figcaption>
    <div className="overflow-x-auto pb-2">
      <ol className="flex min-w-full items-end gap-2">
        {days.map((row) => {
          const value = valueFor(row);
          const height = maximum > 0 && value > 0 ? Math.max(3, value / maximum * 100) : 0;
          return <li className="flex min-w-12 flex-1 flex-col items-center gap-2" key={row.period_date}>
            <span className="text-center text-[10px] tabular-nums text-slate-600">{formatValue(value)}</span>
            <div aria-hidden="true" className="flex h-36 w-full items-end rounded-t bg-slate-50">
              <div className="w-full rounded-t bg-teal-700" style={{ height: `${height}%` }} />
            </div>
            <span className="whitespace-nowrap text-[10px] text-slate-600">{row.group_label}</span>
          </li>;
        })}
      </ol>
    </div>
  </figure>;
}
