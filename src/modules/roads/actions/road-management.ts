"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireActiveRole } from "@/modules/auth/services/authorization";
import { validateRoadInput } from "../schemas/road-input";

export type RoadActionState = {
  error?: string;
  success?: string;
};

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function revalidateRoadPages(roadId?: string) {
  revalidatePath("/roads");
  revalidatePath("/dashboard");
  revalidatePath("/reports/new");
  if (roadId) revalidatePath(`/roads/${roadId}`);
}

export async function createRoadAction(
  _previousState: RoadActionState,
  formData: FormData,
): Promise<RoadActionState> {
  await requireActiveRole("administrator");

  const validation = validateRoadInput({
    roadCode: readText(formData, "roadCode"),
    name: readText(formData, "name"),
    area: readText(formData, "area"),
    description: readText(formData, "description"),
    roadType: readText(formData, "roadType"),
    latitude: readText(formData, "latitude"),
    longitude: readText(formData, "longitude"),
  });

  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("roads").insert({
      road_code: validation.data.roadCode,
      name: validation.data.name,
      area: validation.data.area,
      description: validation.data.description || null,
      road_type: validation.data.roadType || null,
      latitude: validation.data.latitude,
      longitude: validation.data.longitude,
    });

    if (error) {
      return {
        error: error.code === "23505"
          ? "That road identifier is already in use. Choose a unique identifier."
          : "The road could not be saved. Check the information and try again.",
      };
    }
  } catch {
    return { error: "Road management is unavailable. Check the Phase 4 database migration." };
  }

  revalidateRoadPages();
  return { success: "Road saved. Its location is now available on the map." };
}

export async function updateRoadAction(
  _previousState: RoadActionState,
  formData: FormData,
): Promise<RoadActionState> {
  await requireActiveRole("administrator");
  const roadId = readText(formData, "roadId");

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roadId)) {
    return { error: "The selected road identifier is invalid." };
  }

  const validation = validateRoadInput({
    roadCode: readText(formData, "roadCode"),
    name: readText(formData, "name"),
    area: readText(formData, "area"),
    description: readText(formData, "description"),
    roadType: readText(formData, "roadType"),
    latitude: readText(formData, "latitude"),
    longitude: readText(formData, "longitude"),
  });

  if (!validation.success) return { error: validation.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("roads")
      .update({
        road_code: validation.data.roadCode,
        name: validation.data.name,
        area: validation.data.area,
        description: validation.data.description || null,
        road_type: validation.data.roadType || null,
        latitude: validation.data.latitude,
        longitude: validation.data.longitude,
      })
      .eq("id", roadId)
      .select("id")
      .maybeSingle();

    if (error) {
      return {
        error: error.code === "23505"
          ? "That road identifier is already in use. Choose a unique identifier."
          : "The road could not be updated. Check the information and try again.",
      };
    }

    if (!data) return { error: "That road could not be found." };
  } catch {
    return { error: "Road management is unavailable. Check the Phase 4 database migration." };
  }

  revalidateRoadPages(roadId);
  return { success: "Road details updated." };
}

export async function setRoadActiveAction(
  _previousState: RoadActionState,
  formData: FormData,
): Promise<RoadActionState> {
  await requireActiveRole("administrator");
  const roadId = readText(formData, "roadId");
  const activeValue = readText(formData, "isActive");

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roadId)
    || !["true", "false"].includes(activeValue)
  ) {
    return { error: "The road activation request is invalid." };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("roads")
      .update({ is_active: activeValue === "true" })
      .eq("id", roadId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      return { error: "Road status could not be changed. Check your access and try again." };
    }
  } catch {
    return { error: "Road management is unavailable. Check the Phase 4 database migration." };
  }

  revalidateRoadPages(roadId);
  return { success: activeValue === "true" ? "Road activated." : "Road deactivated." };
}
