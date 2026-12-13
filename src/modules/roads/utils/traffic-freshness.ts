import type { TrafficReportFreshnessStatus } from "@/types/database";

export type TrafficFreshnessPresentation = {
  label: string;
  className: string;
};

const freshnessPresentation: Record<TrafficReportFreshnessStatus, TrafficFreshnessPresentation> = {
  fresh: { label: "Fresh", className: "bg-emerald-100 text-emerald-900" },
  becoming_outdated: { label: "Becoming outdated", className: "bg-amber-100 text-amber-950" },
  expired: { label: "Expired", className: "bg-red-100 text-red-900" },
  unknown: { label: "Unknown", className: "bg-slate-200 text-slate-800" },
};

export function getTrafficFreshnessPresentation(
  status: TrafficReportFreshnessStatus,
): TrafficFreshnessPresentation {
  return freshnessPresentation[status];
}

export type FreshnessTransitionRow = {
  next_transition_at: string | null;
  evaluated_at: string;
};

export type FreshnessTransition = {
  transitionAt: string;
  evaluatedAt: string;
};

export function getNextFreshnessTransition(
  rows: readonly FreshnessTransitionRow[],
): FreshnessTransition | null {
  let earliest: FreshnessTransition | null = null;
  let earliestTime = Number.POSITIVE_INFINITY;

  for (const row of rows) {
    if (!row.next_transition_at) continue;

    const transitionTime = Date.parse(row.next_transition_at);
    const evaluatedTime = Date.parse(row.evaluated_at);
    if (!Number.isFinite(transitionTime) || !Number.isFinite(evaluatedTime)) continue;

    if (transitionTime < earliestTime) {
      earliest = { transitionAt: row.next_transition_at, evaluatedAt: row.evaluated_at };
      earliestTime = transitionTime;
    }
  }

  return earliest;
}

export function getFreshnessTransitionDelayMs(transition: FreshnessTransition): number | null {
  const transitionTime = Date.parse(transition.transitionAt);
  const evaluatedTime = Date.parse(transition.evaluatedAt);
  if (!Number.isFinite(transitionTime) || !Number.isFinite(evaluatedTime)) return null;

  return Math.max(0, transitionTime - evaluatedTime);
}

export type FreshnessRefreshRuntime = {
  setTimeout: (callback: () => void, delayMs: number) => unknown;
  clearTimeout: (handle: unknown) => void;
  addVisibilityListener: (listener: () => void) => void;
  removeVisibilityListener: (listener: () => void) => void;
  isVisible: () => boolean;
};

export function startFreshnessRefresh(
  refresh: () => void,
  transition: FreshnessTransition | null,
  runtime: FreshnessRefreshRuntime,
): () => void {
  let timer: unknown;
  if (transition) {
    const delayMs = getFreshnessTransitionDelayMs(transition);
    if (delayMs !== null) timer = runtime.setTimeout(refresh, delayMs);
  }

  const handleVisibility = () => {
    if (runtime.isVisible()) refresh();
  };
  runtime.addVisibilityListener(handleVisibility);

  return () => {
    if (timer !== undefined) runtime.clearTimeout(timer);
    runtime.removeVisibilityListener(handleVisibility);
  };
}
