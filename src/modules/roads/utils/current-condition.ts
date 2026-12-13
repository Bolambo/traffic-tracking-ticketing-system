import type { RoadConditionStatusRow, TrafficCondition } from "@/types/database";

export type RoadConditionCounts = Record<TrafficCondition | "unknown", number>;

export function countRoadConditions(
  roads: readonly Pick<RoadConditionStatusRow, "current_condition">[],
): RoadConditionCounts {
  return roads.reduce<RoadConditionCounts>((counts, road) => {
    counts[road.current_condition] += 1;
    return counts;
  }, {
    free_flowing: 0,
    moderate: 0,
    heavy: 0,
    blocked: 0,
    unknown: 0,
  });
}
