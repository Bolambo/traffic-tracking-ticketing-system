import type { TrafficReportFreshnessStatus } from "@/types/database";
import { getTrafficFreshnessPresentation } from "../utils/traffic-freshness";

export function FreshnessStatusBadge({
  status,
  prefix,
}: {
  status: TrafficReportFreshnessStatus;
  prefix?: string;
}) {
  const presentation = getTrafficFreshnessPresentation(status);
  const label = prefix ? `${prefix}: ${presentation.label}` : presentation.label;

  return (
    <span
      aria-label={label}
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${presentation.className}`}
    >
      {label}
    </span>
  );
}
