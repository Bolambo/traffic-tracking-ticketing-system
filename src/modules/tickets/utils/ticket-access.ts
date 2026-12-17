import type { AppRole } from "@/types/database";

export function canReadTickets(role: AppRole): boolean {
  return role === "administrator" || role === "traffic_officer" || role === "finance_officer";
}

export function canIssueTickets(role: AppRole): boolean {
  return role === "administrator" || role === "traffic_officer";
}

export function canCancelTickets(role: AppRole): boolean {
  return role === "administrator";
}
