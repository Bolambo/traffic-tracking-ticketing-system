import type { TrafficCondition } from "@/types/database";

export type RoadConditionLabel = TrafficCondition | "unknown";

export function formatRoadCondition(condition: RoadConditionLabel): string {
  return condition === "unknown"
    ? "Unknown"
    : condition.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function formatRoadTimestamp(value: string | null): string {
  if (!value) return "No reports";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatObservationAge(value: string | null, now = new Date()): string {
  if (!value) return "No observations";

  const submittedAt = new Date(value).getTime();
  if (!Number.isFinite(submittedAt)) return "Observation time unavailable";

  const elapsedMinutes = Math.max(0, Math.floor((now.getTime() - submittedAt) / 60_000));
  if (elapsedMinutes < 1) return "Just now";
  if (elapsedMinutes < 60) return elapsedMinutes + (elapsedMinutes === 1 ? " minute ago" : " minutes ago");

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return elapsedHours + (elapsedHours === 1 ? " hour ago" : " hours ago");

  const elapsedDays = Math.floor(elapsedHours / 24);
  return elapsedDays + (elapsedDays === 1 ? " day ago" : " days ago");
}
