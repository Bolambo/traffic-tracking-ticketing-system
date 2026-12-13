import type { TrafficIncidentType } from "@/types/database";

export type IncidentInput = {
  roadId: string;
  incidentType: TrafficIncidentType;
  description: string;
};

export type IncidentValidationResult =
  | { success: true; data: IncidentInput }
  | { success: false; error: string };

const incidentTypes = new Set<TrafficIncidentType>([
  "accident",
  "vehicle_breakdown",
  "road_obstruction",
  "road_closure",
  "other_traffic_disruption",
]);

const roadIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateIncidentInput(input: {
  roadId?: unknown;
  incidentType?: unknown;
  description?: unknown;
}): IncidentValidationResult {
  const roadId = typeof input.roadId === "string" ? input.roadId.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";

  if (!roadIdPattern.test(roadId)) return { success: false, error: "Choose an active monitored road." };
  if (typeof input.incidentType !== "string" || !incidentTypes.has(input.incidentType as TrafficIncidentType)) {
    return { success: false, error: "Choose a supported incident type." };
  }
  if (description.length < 1 || description.length > 2000) {
    return { success: false, error: "Description must contain 1 to 2,000 characters." };
  }

  return {
    success: true,
    data: { roadId, incidentType: input.incidentType as TrafficIncidentType, description },
  };
}

export type IncidentEvidenceMetadata = {
  name: string;
  type: string;
  size: number;
};

export type IncidentEvidenceValidation =
  | { success: true }
  | { success: false; error: string };

export const MAX_INCIDENT_EVIDENCE_FILES = 3;
export const MAX_INCIDENT_EVIDENCE_BYTES = 5 * 1024 * 1024;

const acceptedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateIncidentEvidenceFiles(
  files: readonly IncidentEvidenceMetadata[],
): IncidentEvidenceValidation {
  if (files.length > MAX_INCIDENT_EVIDENCE_FILES) {
    return { success: false, error: "Attach no more than three images to one incident." };
  }

  for (const file of files) {
    if (!file.name.trim() || !acceptedMimeTypes.has(file.type.toLocaleLowerCase())) {
      return { success: false, error: "Evidence must be a JPEG, PNG, or WebP image." };
    }
    if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > MAX_INCIDENT_EVIDENCE_BYTES) {
      return { success: false, error: "Each evidence image must be larger than 0 bytes and no larger than 5 MB." };
    }
  }

  return { success: true };
}

export function detectIncidentImageMimeType(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8
    && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 12
    && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "image/webp";
  return null;
}
