"use server";

import { revalidatePath } from "next/cache";
import { requireCompletedProfile } from "@/lib/auth/session";

export interface BookSlotActionState {
  error?: string;
  success?: string;
}

export async function bookSlotAction(
  _prev: BookSlotActionState,
  formData: FormData
): Promise<BookSlotActionState> {
  const { supabase } = await requireCompletedProfile();

  const slotIdsRaw = String(formData.get("slot_ids") ?? "");
  const slotIds = slotIdsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const subjectIdsRaw = String(formData.get("subject_ids") ?? "");
  const fallbackSubjectId = String(formData.get("subject_id") ?? "").trim();

  const subjectIds = subjectIdsRaw
    ? subjectIdsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : fallbackSubjectId
      ? slotIds.map(() => fallbackSubjectId)
      : [];

  const groupCode = String(formData.get("group_code") ?? "").trim();
  const topic = String(formData.get("topic") ?? "").trim();
  const modalityRaw = String(formData.get("modality") ?? "presencial").trim();
  const modality = modalityRaw === "virtual" ? "virtual" : "presencial";

  if (slotIds.length === 0) {
    return { error: "Seleccioná una duración válida antes de confirmar." };
  }
  if (subjectIds.length !== slotIds.length) {
    return {
      error: "Seleccioná una materia válida para cada tramo de tu reserva.",
    };
  }

  const { error } = await supabase.rpc("book_consecutive_slots_multi", {
    p_slot_ids: slotIds,
    p_subject_ids: subjectIds,
    p_group_code: groupCode || undefined,
    p_topic: topic || undefined,
    p_modality: modality,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/horarios");
  revalidatePath("/mis-clases");
  revalidatePath("/admin/horarios");
  return {
    success:
      "Clase reservada correctamente. Podés consultarla o cancelarla desde Mis clases.",
  };
}
