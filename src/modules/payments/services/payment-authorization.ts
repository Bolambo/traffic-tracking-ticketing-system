import "server-only";

import { redirect } from "next/navigation";

import { requireActiveProfile } from "@/modules/auth/services/authorization";
import { canReadPayments, canRecordPayments } from "../utils/payment-access";

export async function requirePaymentReadAccess() {
  const profile = await requireActiveProfile();
  if (!canReadPayments(profile.role)) redirect("/dashboard?reason=forbidden");
  return profile;
}

export async function requirePaymentRecordAccess() {
  const profile = await requireActiveProfile();
  if (!canRecordPayments(profile.role)) redirect("/dashboard?reason=forbidden");
  return profile;
}
