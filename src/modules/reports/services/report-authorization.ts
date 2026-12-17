import "server-only";

import { redirect } from "next/navigation";
import { requireActiveProfile } from "@/modules/auth/services/authorization";
import { canAccessReport, type ReportKind } from "../utils/report-access";

export async function requireReportAccess(kind: ReportKind) {
  const profile = await requireActiveProfile();
  if (!canAccessReport(profile.role, kind)) redirect("/dashboard?reason=forbidden");
  return profile;
}
