import type { RoadInput } from "../types/road";

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

type RoadInputValue = {
  roadCode?: unknown;
  name?: unknown;
  area?: unknown;
  description?: unknown;
  roadType?: unknown;
  latitude?: unknown;
  longitude?: unknown;
};

function text(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

function coordinate(value: unknown, field: string, min: number, max: number): ValidationResult<number> {
  const raw = text(value);

  if (!raw || !/^-?\d+(?:\.\d{1,6})?$/.test(raw)) {
    return { success: false, error: `${field} must be a number with at most six decimal places.` };
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return { success: false, error: `${field} must be between ${min} and ${max}.` };
  }

  return { success: true, data: parsed };
}

export function validateRoadInput(input: RoadInputValue): ValidationResult<RoadInput> {
  const roadCode = text(input.roadCode)?.toUpperCase() ?? "";
  const name = text(input.name) ?? "";
  const area = text(input.area) ?? "";
  const description = text(input.description) ?? "";
  const roadType = text(input.roadType) ?? "";

  if (!/^[A-Z0-9][A-Z0-9_-]{1,23}$/.test(roadCode)) {
    return { success: false, error: "Use a unique road identifier with 2–24 letters, numbers, hyphens or underscores." };
  }

  if (name.length < 2 || name.length > 120) {
    return { success: false, error: "Road name must be between 2 and 120 characters." };
  }

  if (area.length < 2 || area.length > 120) {
    return { success: false, error: "Area or location must be between 2 and 120 characters." };
  }

  if (description.length > 1000) {
    return { success: false, error: "Description must be 1000 characters or fewer." };
  }

  if (roadType && (roadType.length < 2 || roadType.length > 60)) {
    return { success: false, error: "Road type must be between 2 and 60 characters." };
  }

  const latitude = coordinate(input.latitude, "Latitude", -90, 90);
  if (!latitude.success) return latitude;

  const longitude = coordinate(input.longitude, "Longitude", -180, 180);
  if (!longitude.success) return longitude;

  return {
    success: true,
    data: {
      roadCode,
      name,
      area,
      description,
      roadType,
      latitude: latitude.data,
      longitude: longitude.data,
    },
  };
}
