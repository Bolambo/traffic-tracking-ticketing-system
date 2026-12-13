"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import type { RoadConditionStatusRow } from "@/types/database";
import { getNextFreshnessTransition, startFreshnessRefresh } from "@/modules/roads/utils/traffic-freshness";

export function TrafficFreshnessRefresh({ roads }: { roads: readonly RoadConditionStatusRow[] }) {
  const router = useRouter();

  useEffect(() => {
    const transition = getNextFreshnessTransition(roads);
    const runtime = {
      setTimeout: (callback: () => void, delayMs: number) => window.setTimeout(callback, delayMs),
      clearTimeout: (handle: unknown) => window.clearTimeout(handle as number),
      addVisibilityListener: (listener: () => void) => document.addEventListener("visibilitychange", listener),
      removeVisibilityListener: (listener: () => void) => document.removeEventListener("visibilitychange", listener),
      isVisible: () => document.visibilityState === "visible",
    };

    return startFreshnessRefresh(() => router.refresh(), transition, runtime);
  }, [roads, router]);

  return null;
}
