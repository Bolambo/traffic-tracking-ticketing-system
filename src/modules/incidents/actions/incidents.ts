"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canResolveIncident } from "../utils/incident-permissions";
import { requireIncidentAccess } from "../services/incident-authorization";
import { getIncidentResolutionTarget } from "../queries/incidents";
import {
  detectIncidentImageMimeType,
  validateIncidentEvidenceFiles,
  validateIncidentInput,
} from "../schemas/incident-input";

export type IncidentActionState = {
  error?: string;
  success?: string;
  incidentId?: string;
};

const imageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function textValue(formData: FormData, field: string): string {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

function readEvidenceFiles(formData: FormData): File[] {
  return formData.getAll("evidence").filter((entry): entry is File =>
    typeof entry !== "string" && entry.name.trim().length > 0,
  );
}

export async function createIncidentAction(
  _previousState: IncidentActionState,
  formData: FormData,
): Promise<IncidentActionState> {
  const profile = await requireIncidentAccess();
  const validation = validateIncidentInput({
    roadId: textValue(formData, "roadId"),
    incidentType: textValue(formData, "incidentType"),
    description: textValue(formData, "description"),
  });
  if (!validation.success) return { error: validation.error };

  const files = readEvidenceFiles(formData);
  const fileValidation = validateIncidentEvidenceFiles(files);
  if (!fileValidation.success) return { error: fileValidation.error };

  const preparedFiles: Array<{ file: File; mimeType: string; bytes: Uint8Array }> = [];
  try {
    for (const file of files) {
      const mimeType = file.type.toLocaleLowerCase();
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (detectIncidentImageMimeType(bytes) !== mimeType) {
        return { error: "The evidence file contents do not match a JPEG, PNG, or WebP image." };
      }
      preparedFiles.push({ file, mimeType, bytes });
    }
  } catch {
    return { error: "Evidence files could not be read. Select the images again and retry." };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: incidentId, error: createError } = await supabase.rpc("create_traffic_incident", {
      p_road_id: validation.data.roadId,
      p_incident_type: validation.data.incidentType,
      p_description: validation.data.description,
    });

    if (createError || !incidentId) {
      return {
        error: createError?.code === "23503"
          ? "That road is inactive or unavailable. Refresh and choose an active road."
          : "The incident could not be created. Confirm your active incident access and retry.",
      };
    }

    const uploadedPaths: string[] = [];
    let failedUploads = 0;
    for (const prepared of preparedFiles) {
      const path = `${profile.id}/${incidentId}/${randomUUID()}.${imageExtensions[prepared.mimeType]}`;
      const { error } = await supabase.storage
        .from("traffic-incident-evidence")
        .upload(path, prepared.bytes, {
          contentType: prepared.mimeType,
          upsert: false,
        });

      if (error) failedUploads += 1;
      else uploadedPaths.push(path);
    }

    if (uploadedPaths.length > 0) {
      const { error } = await supabase.rpc("add_traffic_incident_evidence", {
        p_incident_id: incidentId,
        p_evidence_paths: uploadedPaths,
      });

      if (error) {
        await supabase.storage.from("traffic-incident-evidence").remove(uploadedPaths);
        revalidatePath("/incidents");
        revalidatePath("/dashboard");
        return {
          success: `Incident ${incidentId} was saved, but its evidence references could not be recorded. Open the incident and contact an Administrator.`,
          incidentId,
        };
      }
    }

    revalidatePath("/incidents");
    revalidatePath("/incidents/history");
    revalidatePath("/dashboard");
    revalidatePath(`/incidents/${incidentId}`);

    const success = failedUploads > 0
      ? `Incident created. ${uploadedPaths.length} of ${preparedFiles.length} evidence images uploaded; ${failedUploads} could not be uploaded.`
      : "Incident created and saved.";
    return { success, incidentId };
  } catch {
    return { error: "Incident reporting is unavailable. Retry after the connection is restored." };
  }
}

export async function resolveIncidentAction(
  _previousState: IncidentActionState,
  formData: FormData,
): Promise<IncidentActionState> {
  const profile = await requireIncidentAccess();
  const incidentId = textValue(formData, "incidentId").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(incidentId)) {
    return { error: "The incident could not be identified." };
  }

  const resolutionNotes = textValue(formData, "resolutionNotes").trim();
  if (resolutionNotes.length > 2000) return { error: "Resolution notes must be 2,000 characters or fewer." };

  const target = await getIncidentResolutionTarget(incidentId);
  if (target.state !== "available" || !canResolveIncident(profile, target.data)) {
    return { error: "You are not authorized to resolve this active incident." };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("resolve_traffic_incident", {
      p_incident_id: incidentId,
      p_resolution_notes: resolutionNotes || null,
    });

    if (error) return { error: "The incident could not be resolved. It may already be resolved or your access may have changed." };
  } catch {
    return { error: "Incident resolution is unavailable. Retry after the connection is restored." };
  }

  revalidatePath("/incidents");
  revalidatePath("/incidents/history");
  revalidatePath("/dashboard");
  revalidatePath(`/incidents/${incidentId}`);
  return { success: "Incident resolved and retained in the history." };
}
