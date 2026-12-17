import type { AppRole } from "@/types/database";

export type ReportKind = "traffic" | "incidents" | "tickets" | "payments" | "audit";

export function canAccessReport(role: AppRole, kind: ReportKind): boolean {
  if (kind === "traffic" || kind === "incidents") return role === "administrator" || role === "traffic_officer";
  if (kind === "tickets") return true;
  if (kind === "payments") return role === "administrator" || role === "finance_officer";
  return role === "administrator";
}
