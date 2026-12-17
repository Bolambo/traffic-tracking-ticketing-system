import type { AppRole } from "@/types/database";

export function canReadPayments(role: AppRole): boolean {
  return role === "administrator" || role === "finance_officer";
}

export function canRecordPayments(role: AppRole): boolean {
  return role === "administrator" || role === "finance_officer";
}
