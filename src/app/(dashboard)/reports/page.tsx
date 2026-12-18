import Link from "next/link";
import { requireActiveProfile } from "@/modules/auth/services/authorization";
import { canAccessReport } from "@/modules/reports/utils/report-access";

const reports = [
  { kind: "traffic" as const, href: "/reports/traffic", title: "Traffic reports", detail: "Current conditions, observation history and congestion patterns." },
  { kind: "incidents" as const, href: "/reports/incidents", title: "Incident reports", detail: "Recorded incidents, ownership, status and resolution history." },
  { kind: "tickets" as const, href: "/reports/tickets", title: "Ticket reports", detail: "Ticket totals, trends, issuing officers and violation categories." },
  { kind: "payments" as const, href: "/reports/payments", title: "Payments and revenue", detail: "Recorded payments, receipts, collection trends and outstanding fines." },
];

export default async function ReportsPage() {
  const profile = await requireActiveProfile();
  const visible = reports.filter((report) => canAccessReport(profile.role, report.kind));
  return <div className="space-y-7 pb-10">
    <header className="border-b border-slate-200 pb-6"><p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Reports and analytics</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Operational reports</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Reports use saved system records. Filters are applied to database queries and amounts use recorded ticket and payment values.</p></header>
    <div className="grid gap-4 md:grid-cols-2">{visible.map((report) => <Link className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-500 hover:shadow-md" href={report.href} key={report.kind}><h2 className="text-lg font-semibold text-slate-950">{report.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{report.detail}</p><span className="mt-4 inline-block text-sm font-semibold text-teal-800">Open report →</span></Link>)}</div>
    {profile.role === "administrator" ? <Link className="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800" href="/audit">Open audit history</Link> : null}
  </div>;
}
