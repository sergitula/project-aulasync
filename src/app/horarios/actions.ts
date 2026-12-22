"use server";

import { revalidatePath } from "next/cache";
import { requireCompletedProfile } from "@/lib/auth/session";
import { notifyTeacherOfBookingChange } from "@/lib/email/teacher-notifications";

export interface BookSlotActionState {
  error?: string;
  success?: string;
}

export async function bookSlotAction(
  _prev: BookSlotActionState,
  formData: FormData
): Promise<BookSlotActionState> {
  const { supabase, profile } = await requireCompletedProfile();

  // Verificar estado operativo global antes de aceptar nuevas reservas online
  const { data: siteFlags } = await supabase
    .from("app_settings")
    .select("student_booking_enabled, recess_enabled")
    .eq("id", 1)
    .maybeSingle();

  if (siteFlags?.recess_enabled) {
    return {
      error:
        "Estamos en período de receso. Las reservas online se habilitarán nuevamente al regresar.",
    };
  }
  if (siteFlags && siteFlags.student_booking_enabled === false) {
    return {
      error:
        "Las reservas online están pausadas temporalmente. Coordiná tu horario directamente con el docente.",
    };
  }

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
  const targetStudentId = String(formData.get("target_student_id") ?? "").trim();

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
    p_target_student_id: targetStudentId || undefined,
  });

  if (error) {
    return { error: error.message };
  }

  // Aviso instantáneo al docente (no bloqueante)
  const [{ data: slotRows }, { data: subjectRows }] = await Promise.all([
    supabase
      .from("schedule_slots")
      .select("slot_date, start_time, end_time")
      .in("id", slotIds)
      .order("start_time", { ascending: true }),
    supabase
      .from("subjects")
      .select("name")
      .in("id", Array.from(new Set(subjectIds))),
  ]);

  if (slotRows && slotRows.length > 0) {
    const firstSlot = slotRows[0];
    const lastSlot = slotRows[slotRows.length - 1];
    const studentName =
      `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() ||
      profile.email ||
      "Alumno";
    const subjectName =
      (subjectRows ?? []).map((s) => s.name).join(" / ") || "Clase particular";

    await notifyTeacherOfBookingChange(supabase, {
      eventType: "booked",
      studentName,
      studentEmail: profile.email,
      subjectName,
      slotDate: firstSlot.slot_date,
      startTime: firstSlot.start_time,
      endTime: lastSlot.end_time,
      modality,
    });
  }

  revalidatePath("/horarios");
  revalidatePath("/mis-clases");
  revalidatePath("/admin/horarios");
  revalidatePath("/admin");
  return {
    success:
      "Clase reservada correctamente. Podés consultarla o cancelarla desde Mis clases.",
  };
}
