import type { TrafficCondition } from "@/types/database";
import type { TrafficReportInput } from "../types/road";
import type { ValidationResult } from "./road-input";

const trafficConditions = new Set<TrafficCondition>([
  "free_flowing",
  "moderate",
  "heavy",
  "blocked",
]);

export function validateTrafficReportInput(input: {
  roadId?: unknown;
  condition?: unknown;
  description?: unknown;
}): ValidationResult<TrafficReportInput> {
  const roadId = typeof input.roadId === "string" ? input.roadId.trim() : "";
  const condition = input.condition;
  const description = typeof input.description === "string" ? input.description.trim() : "";

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roadId)) {
    return { success: false, error: "Choose an available road." };
  }

  if (typeof condition !== "string" || !trafficConditions.has(condition as TrafficCondition)) {
    return { success: false, error: "Choose a supported traffic condition." };
  }

  if (description.length > 1000) {
    return { success: false, error: "Report note must be 1000 characters or fewer." };
  }

  return {
    success: true,
    data: {
      roadId,
      condition: condition as TrafficCondition,
      description: description || null,
    },
  };
}
