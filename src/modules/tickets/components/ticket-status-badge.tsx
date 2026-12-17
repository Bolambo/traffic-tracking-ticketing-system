import type { TicketStatus } from "@/types/database";

const labels: Record<TicketStatus, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  cancelled: "Cancelled",
};

const styles: Record<TicketStatus, string> = {
  unpaid: "bg-amber-100 text-amber-950",
  paid: "bg-emerald-100 text-emerald-950",
  cancelled: "bg-slate-200 text-slate-800",
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}>{labels[status]}</span>;
}
