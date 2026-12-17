import "server-only";

import { redirect } from "next/navigation";

import { requireActiveProfile } from "@/modules/auth/services/authorization";
import { canCancelTickets, canIssueTickets, canReadTickets } from "../utils/ticket-access";

export async function requireTicketReadAccess() {
  const profile = await requireActiveProfile();
  if (!canReadTickets(profile.role)) redirect("/dashboard?reason=forbidden");
  return profile;
}

export async function requireTicketIssueAccess() {
  const profile = await requireActiveProfile();
  if (!canIssueTickets(profile.role)) redirect("/dashboard?reason=forbidden");
  return profile;
}

export async function requireTicketCancellationAccess() {
  const profile = await requireActiveProfile();
  if (!canCancelTickets(profile.role)) redirect("/dashboard?reason=forbidden");
  return profile;
}
