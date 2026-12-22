"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { requireAdmin } from "@/lib/auth/session";
import {
  addDaysIso,
  formatDurationMinutes,
  formatIsoDateLong,
  formatTimeShort,
  getDayOfWeekFromIso,
  getTodayIsoInTimeZone,
  minutesToPgTime,
  timeToMinutes,
} from "@/lib/date-utils";
import { getAppBaseUrl, sendTransactionalEmail } from "@/lib/email/mailer";
import {
  buildAdminAddedBookingEmail,
  buildAdminRemovedBookingEmail,
  buildConfirmationReminderEmail,
  buildSlotSuspendedEmail,
} from "@/lib/email/templates";
import { sendPendingConfirmations } from "@/lib/email/send-pending-confirmations";

interface AffectedBookingForEmail {
  session_group_id: string;
  student: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  } | null;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
  } | null;
}

async function notifySuspendedStudents(
  supabase: SupabaseClient<Database>,
  affectedBookings: AffectedBookingForEmail[],
  reason: string | null
) {
  if (affectedBookings.length === 0) {
    return { sent: 0, skippedNoProvider: 0, failed: 0 };
  }

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone")
    .eq("id", 1)
    .single();

  const todayIso = getTodayIsoInTimeZone(
    settings?.timezone ?? "America/Argentina/Buenos_Aires"
  );
  const { data: availableRaw } = await supabase.rpc(
    "get_public_schedule_availability",
    {
      p_from: todayIso,
      p_to: addDaysIso(todayIso, 10),
    }
  );

  const alternativeSlots = (availableRaw ?? [])
    .filter(
      (s) =>
        !s.is_blocked &&
        (s.active_bookings_count === 0 ||
          (s.effective_capacity_mode === "mixed" &&
            s.active_bookings_count < s.effective_max_capacity))
    )
    .slice(0, 5)
    .map((s) => ({
      slotDate: s.slot_date,
      startTime: s.start_time,
      endTime: s.end_time,
    }));

  // Agrupar por alumno + fecha para enviar 1 solo correo por alumno afectado
  const byStudent = new Map<
    string,
    {
      studentId: string;
      email: string;
      studentName: string;
      sessionGroupId: string;
      slotDate: string;
      startTime: string;
      endTime: string;
    }
  >();

  for (const b of affectedBookings) {
    const email = b.student?.email?.trim();
    if (!email || !b.student || !b.slot) continue;
    const key = `${b.student.id}::${b.slot.slot_date}`;
    const existing = byStudent.get(key);
    if (!existing) {
      byStudent.set(key, {
        studentId: b.student.id,
        email,
        studentName:
          `${b.student.first_name ?? ""} ${b.student.last_name ?? ""}`.trim() ||
          "alumno",
        sessionGroupId: b.session_group_id,
        slotDate: b.slot.slot_date,
        startTime: b.slot.start_time,
        endTime: b.slot.end_time,
      });
    } else {
      if (b.slot.start_time < existing.startTime) {
        existing.startTime = b.slot.start_time;
      }
      if (b.slot.end_time > existing.endTime) {
        existing.endTime = b.slot.end_time;
      }
    }
  }

  const scheduleUrl = `${getAppBaseUrl()}/horarios`;
  let sent = 0;
  let skippedNoProvider = 0;
  let failed = 0;

  for (const recipient of byStudent.values()) {
    const mail = buildSlotSuspendedEmail({
      studentName: recipient.studentName,
      slotDate: recipient.slotDate,
      startTime: recipient.startTime,
      endTime: recipient.endTime,
      reason,
      alternativeSlots,
      scheduleUrl,
    });

    const res = await sendTransactionalEmail({
      to: recipient.email,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });

    await supabase.from("notification_logs").insert({
      notification_type: "slot_suspended",
      recipient_email: recipient.email,
      student_id: recipient.studentId,
      session_group_id: recipient.sessionGroupId,
      subject: mail.subject,
      status: res.status,
      provider: res.provider,
      error_message: res.errorMessage ?? null,
    });

    if (res.status === "sent") sent += 1;
    else if (res.status === "skipped_no_provider") skippedNoProvider += 1;
    else failed += 1;
  }

  return { sent, skippedNoProvider, failed };
}

export interface ScheduleActionState {
  error?: string;
  success?: string;
}

export async function updateAppSettings(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();

  const mode = String(formData.get("default_capacity_mode") ?? "strict");
  const maxMixed = Number(formData.get("default_mixed_capacity") ?? 2);
  const rawLead = formData.get("confirmation_lead_minutes");
  const hasLead = rawLead !== null && String(rawLead).trim() !== "";
  const leadMinutes = hasLead ? Number(rawLead) : null;
  const timezone = String(formData.get("timezone") ?? "America/Argentina/Buenos_Aires").trim();
  const currency = String(formData.get("currency") ?? "ARS").trim().toUpperCase();

  if (mode !== "strict" && mode !== "mixed") {
    return { error: "Modalidad de cupo inválida." };
  }
  if (!Number.isInteger(maxMixed) || maxMixed < 1 || maxMixed > 20) {
    return { error: "El cupo mixto por defecto debe ser un número entre 1 y 20." };
  }
  if (
    leadMinutes !== null &&
    (!Number.isInteger(leadMinutes) || leadMinutes < 15 || leadMinutes > 1440)
  ) {
    return { error: "La antelación de confirmación debe estar entre 15 y 1440 minutos." };
  }

  const updatePayload: Database["public"]["Tables"]["app_settings"]["Update"] = {
    default_capacity_mode: mode,
    default_mixed_capacity: maxMixed,
    timezone: timezone || "America/Argentina/Buenos_Aires",
    currency: currency || "ARS",
  };
  if (leadMinutes !== null) {
    updatePayload.confirmation_lead_minutes = leadMinutes;
  }

  const { error } = await supabase
    .from("app_settings")
    .update(updatePayload)
    .eq("id", 1);

  if (error) {
    return { error: "No se pudo guardar la configuración global." };
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/admin/configuracion");
  revalidatePath("/horarios");
  return { success: "Configuración global guardada correctamente." };
}

function inferShiftFromMinutes(startMinutes: number): "morning" | "afternoon" {
  return startMinutes < 13 * 60 ? "morning" : "afternoon";
}

export async function createScheduleTemplatesByRange(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();

  const daysRaw = formData.getAll("days").map((v) => Number(v));
  const validDays = daysRaw.filter(
    (d) => Number.isInteger(d) && d >= 0 && d <= 6
  );
  const startTime = String(formData.get("start_time") ?? "");
  const endTime = String(formData.get("end_time") ?? "");
  const blockMinutes = Number(formData.get("block_minutes") ?? 30);
  const modeRaw = String(formData.get("capacity_mode") ?? "");

  if (validDays.length === 0) {
    return { error: "Seleccioná al menos un día de la semana." };
  }
  if (!startTime || !endTime || endTime <= startTime) {
    return { error: "La hora de fin debe ser posterior a la hora de inicio." };
  }
  if (![30, 45, 60].includes(blockMinutes)) {
    return { error: "Elegí bloques base de 30, 45 o 60 minutos." };
  }

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  if (endMin - startMin < blockMinutes) {
    return {
      error: `El rango horario debe durar al menos ${blockMinutes} minutos.`,
    };
  }

  const capacityMode =
    modeRaw === "strict" || modeRaw === "mixed" ? modeRaw : null;

  const rows: {
    day_of_week: number;
    start_time: string;
    end_time: string;
    shift: "morning" | "afternoon";
    capacity_mode: "strict" | "mixed" | null;
    is_active: boolean;
  }[] = [];

  for (const day of validDays) {
    for (
      let cursor = startMin;
      cursor + blockMinutes <= endMin;
      cursor += blockMinutes
    ) {
      rows.push({
        day_of_week: day,
        start_time: minutesToPgTime(cursor),
        end_time: minutesToPgTime(cursor + blockMinutes),
        shift: inferShiftFromMinutes(cursor),
        capacity_mode: capacityMode,
        is_active: true,
      });
    }
  }

  const { data: inserted, error } = await supabase
    .from("schedule_templates")
    .upsert(rows, {
      onConflict: "day_of_week,start_time,end_time",
      ignoreDuplicates: true,
    })
    .select("id");

  if (error) {
    return { error: "No se pudieron crear los bloques de la jornada." };
  }

  revalidatePath("/admin/horarios");
  const count = inserted?.length ?? 0;
  return {
    success:
      count > 0
        ? `Se agregaron ${count} bloque(s) de ${blockMinutes} min a tu plantilla semanal.`
        : "Todos esos bloques ya estaban cargados en tu plantilla.",
  };
}

export async function deleteScheduleTemplate(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await supabase.from("schedule_templates").delete().eq("id", id);
  revalidatePath("/admin/horarios");
}

export async function deleteTemplatesByDay(formData: FormData) {
  const { supabase } = await requireAdmin();
  const day = Number(formData.get("day_of_week"));
  if (!Number.isInteger(day) || day < 0 || day > 6) return;
  await supabase.from("schedule_templates").delete().eq("day_of_week", day);
  revalidatePath("/admin/horarios");
}

export async function deleteAllTemplates() {
  const { supabase } = await requireAdmin();
  await supabase
    .from("schedule_templates")
    .delete()
    .gte("day_of_week", 0);
  revalidatePath("/admin/horarios");
}

export async function generateSlotsFromTemplates(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const rawDays = formData.get("days");
  const rawWeeks = formData.get("weeks");
  const parsedDays =
    rawDays !== null && String(rawDays).trim() !== ""
      ? Math.round(Number(rawDays))
      : Math.round(Number(rawWeeks ?? 2) * 7);

  if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 60) {
    return {
      error: "Ingresá una cantidad de días válida entre 1 y 60.",
    };
  }
  const totalDays = parsedDays;

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone")
    .eq("id", 1)
    .single();

  const { data: templates } = await supabase
    .from("schedule_templates")
    .select("*")
    .eq("is_active", true);

  if (!templates || templates.length === 0) {
    return { error: "Primero agregá al menos un bloque en tu plantilla semanal." };
  }

  const todayIso = getTodayIsoInTimeZone(
    settings?.timezone ?? "America/Argentina/Buenos_Aires"
  );

  const slotsToUpsert: {
    template_id: string;
    slot_date: string;
    start_time: string;
    end_time: string;
    shift: "morning" | "afternoon";
    capacity_mode: "strict" | "mixed" | null;
    max_mixed_capacity: number | null;
  }[] = [];

  for (let offset = 0; offset < totalDays; offset++) {
    const dateIso = addDaysIso(todayIso, offset);
    const dow = getDayOfWeekFromIso(dateIso);
    for (const tpl of templates) {
      if (tpl.day_of_week === dow) {
        slotsToUpsert.push({
          template_id: tpl.id,
          slot_date: dateIso,
          start_time: tpl.start_time,
          end_time: tpl.end_time,
          shift: tpl.shift,
          capacity_mode: tpl.capacity_mode,
          max_mixed_capacity: tpl.max_mixed_capacity,
        });
      }
    }
  }

  if (slotsToUpsert.length === 0) {
    return { error: "No hubo coincidencias de días para generar franjas." };
  }

  const { data: inserted, error } = await supabase
    .from("schedule_slots")
    .upsert(slotsToUpsert, {
      onConflict: "slot_date,start_time,end_time",
      ignoreDuplicates: true,
    })
    .select("id");

  if (error) {
    return { error: "Error al generar las franjas horarias." };
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  const count = inserted?.length ?? 0;
  return {
    success:
      count > 0
        ? `Se generaron ${count} franjas nuevas para los próximos ${totalDays} día(s).`
        : `Todas las franjas para los próximos ${totalDays} día(s) ya estaban generadas.`,
  };
}

export async function createSingleSlot(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();

  const slotDate = String(formData.get("slot_date") ?? "");
  const startTime = String(formData.get("start_time") ?? "");
  const endTime = String(formData.get("end_time") ?? "");

  if (!slotDate || !startTime || !endTime || endTime <= startTime) {
    return { error: "Completá una fecha y rango horario válido." };
  }

  const shift = inferShiftFromMinutes(timeToMinutes(startTime));

  const { error } = await supabase.from("schedule_slots").insert({
    slot_date: slotDate,
    start_time: startTime,
    end_time: endTime,
    shift,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya existe una franja exacta en esa fecha y horario." };
    }
    return { error: "No se pudo crear la franja puntual." };
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  return { success: "Franja puntual creada correctamente." };
}

export async function updateSlotCapacity(formData: FormData) {
  const { supabase } = await requireAdmin();
  const slotId = String(formData.get("slot_id") ?? "");
  const modeRaw = String(formData.get("capacity_mode") ?? "");
  const maxRaw = String(formData.get("max_mixed_capacity") ?? "");

  if (!slotId) return;

  const capacityMode =
    modeRaw === "strict" || modeRaw === "mixed" ? modeRaw : null;
  const maxMixed =
    capacityMode === "mixed" && maxRaw ? Math.max(1, Number(maxRaw)) : null;

  await supabase
    .from("schedule_slots")
    .update({
      capacity_mode: capacityMode,
      max_mixed_capacity: maxMixed,
    })
    .eq("id", slotId);

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
}

export async function updateSlotsCapacityRangeByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const fromDate = String(formData.get("from_date") ?? "");
  const toDate = String(formData.get("to_date") ?? fromDate);
  const startTime = String(formData.get("start_time") ?? "");
  const endTime = String(formData.get("end_time") ?? "");
  const modeRaw = String(formData.get("capacity_mode") ?? "");
  const maxRaw = String(formData.get("max_mixed_capacity") ?? "");

  if (!fromDate || !toDate) {
    return { error: "Indicá un rango de fechas válido." };
  }
  if (toDate < fromDate) {
    return {
      error: "La fecha hasta debe ser igual o posterior a la fecha desde.",
    };
  }
  if (startTime && endTime && endTime <= startTime) {
    return { error: "La hora de fin debe ser posterior a la hora de inicio." };
  }

  const capacityMode =
    modeRaw === "strict" || modeRaw === "mixed" ? modeRaw : null;
  const maxMixed =
    capacityMode === "mixed" && maxRaw
      ? Math.min(20, Math.max(1, Math.round(Number(maxRaw))))
      : null;

  let query = supabase
    .from("schedule_slots")
    .update({
      capacity_mode: capacityMode,
      max_mixed_capacity: maxMixed,
    })
    .gte("slot_date", fromDate)
    .lte("slot_date", toDate);

  if (startTime) {
    query = query.gte("start_time", startTime);
  }
  if (endTime) {
    query = query.lte("end_time", endTime);
  }

  const { data: updated, error } = await query.select("id");

  if (error) {
    return { error: "No se pudo actualizar la modalidad de cupo en ese rango." };
  }

  const count = updated?.length ?? 0;
  if (count === 0) {
    return { error: "No se encontraron franjas dentro de ese rango." };
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");

  const label =
    capacityMode === "strict"
      ? "Modalidad Estricta"
      : capacityMode === "mixed"
        ? `Modalidad Mixta (hasta ${maxMixed ?? 2})`
        : "Heredar configuración global";

  return {
    success: `Se actualizó el cupo de ${count} franja(s) a ${label}.`,
  };
}

export async function blockSlotByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const slotId = String(formData.get("slot_id") ?? "");
  const reason = String(formData.get("blocked_reason") ?? "").trim();

  if (!slotId) return { error: "Franja inválida." };

  const { data: affectedBefore } = await supabase
    .from("bookings")
    .select(
      `
      session_group_id,
      student:profiles!bookings_student_id_fkey (
        id,
        first_name,
        last_name,
        email
      ),
      slot:schedule_slots!bookings_slot_id_fkey (
        slot_date,
        start_time,
        end_time
      )
    `
    )
    .eq("slot_id", slotId)
    .in("status", ["booked", "confirmed"]);

  const { data: affected, error } = await supabase.rpc("admin_block_slot", {
    p_slot_id: slotId,
    p_blocked_reason: reason || undefined,
  });

  if (error) {
    return { error: error.message };
  }

  const emailStats = await notifySuspendedStudents(
    supabase,
    (affectedBefore ?? []) as unknown as AffectedBookingForEmail[],
    reason || null
  );

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  revalidatePath("/mis-clases");

  if (!affected || affected === 0) {
    return { success: "Turno bloqueado correctamente." };
  }

  const mailNote =
    emailStats.sent > 0
      ? `Se enviaron ${emailStats.sent} correo(s) de aviso con horarios alternativos.`
      : emailStats.skippedNoProvider > 0
        ? "Configurá Resend o SMTP en .env para enviar los correos de aviso (quedó registrado en el historial)."
        : "Revisá el historial de notificaciones.";

  return {
    success: `Turno bloqueado y ${affected} reserva(s) cancelada(s). ${mailNote}`,
  };
}

export async function unblockSlotByAdmin(formData: FormData) {
  const { supabase } = await requireAdmin();
  const slotId = String(formData.get("slot_id") ?? "");
  if (!slotId) return;

  await supabase
    .from("schedule_slots")
    .update({ is_blocked: false, blocked_reason: null })
    .eq("id", slotId);

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
}

export async function blockSlotsRangeByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const slotDate = String(formData.get("slot_date") ?? "");
  const startTime = String(formData.get("start_time") ?? "");
  const endTime = String(formData.get("end_time") ?? "");
  const reason = String(formData.get("blocked_reason") ?? "").trim();

  if (!slotDate || !startTime || !endTime || endTime <= startTime) {
    return { error: "Indicá una fecha y un rango horario válido para bloquear." };
  }

  const { data: rangeSlots } = await supabase
    .from("schedule_slots")
    .select("id")
    .eq("slot_date", slotDate)
    .gte("start_time", startTime)
    .lte("end_time", endTime);

  const rangeSlotIds = (rangeSlots ?? []).map((s) => s.id);
  const { data: affectedBefore } =
    rangeSlotIds.length > 0
      ? await supabase
          .from("bookings")
          .select(
            `
            session_group_id,
            student:profiles!bookings_student_id_fkey (
              id,
              first_name,
              last_name,
              email
            ),
            slot:schedule_slots!bookings_slot_id_fkey (
              slot_date,
              start_time,
              end_time
            )
          `
          )
          .in("slot_id", rangeSlotIds)
          .in("status", ["booked", "confirmed"])
      : { data: [] };

  const { data, error } = await supabase.rpc("admin_block_slots_range", {
    p_slot_date: slotDate,
    p_start_time: startTime,
    p_end_time: endTime,
    p_blocked_reason: reason || undefined,
  });

  if (error) {
    return { error: error.message };
  }

  const result = Array.isArray(data) ? data[0] : data;
  const blockedCount = result?.blocked_slots ?? 0;
  const cancelledCount = result?.cancelled_bookings ?? 0;

  const emailStats = await notifySuspendedStudents(
    supabase,
    (affectedBefore ?? []) as unknown as AffectedBookingForEmail[],
    reason || null
  );

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  revalidatePath("/mis-clases");

  if (blockedCount === 0) {
    return { error: "No se encontraron franjas dentro de ese rango horario." };
  }

  if (cancelledCount === 0) {
    return {
      success: `Se bloquearon ${blockedCount} franja(s) correctamente sin reservas afectadas.`,
    };
  }

  const mailNote =
    emailStats.sent > 0
      ? `Se enviaron ${emailStats.sent} correo(s) a los alumnos afectados.`
      : emailStats.skippedNoProvider > 0
        ? "Falta configurar Resend o SMTP en .env (los avisos quedaron registrados en el historial)."
        : "Revisá el historial de notificaciones.";

  return {
    success: `Se bloquearon ${blockedCount} franja(s) y se cancelaron ${cancelledCount} reserva(s). ${mailNote}`,
  };
}

export async function deleteEmptySlotsRangeByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const fromDate = String(formData.get("from_date") ?? "");
  const toDate = String(formData.get("to_date") ?? fromDate);
  const startTime = String(formData.get("start_time") ?? "");
  const endTime = String(formData.get("end_time") ?? "");

  if (!fromDate || !toDate) {
    return { error: "Indicá un rango de fechas válido para eliminar turnos." };
  }
  if (toDate < fromDate) {
    return { error: "La fecha hasta debe ser igual o posterior a la fecha desde." };
  }
  if (startTime && endTime && endTime <= startTime) {
    return { error: "La hora de fin debe ser posterior a la hora de inicio." };
  }

  const { data, error } = await supabase.rpc(
    "admin_delete_slots_by_date_range",
    {
      p_from_date: fromDate,
      p_to_date: toDate,
      p_start_time: startTime || undefined,
      p_end_time: endTime || undefined,
    }
  );

  if (error) {
    return { error: error.message };
  }

  const result = Array.isArray(data) ? data[0] : data;
  const deleted = result?.deleted_slots ?? 0;
  const skipped = result?.skipped_with_bookings ?? 0;

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");

  if (deleted === 0 && skipped === 0) {
    return { error: "No había franjas en ese rango de fechas para eliminar." };
  }

  return {
    success:
      skipped > 0
        ? `Se eliminaron ${deleted} turno(s) vacío(s). Se conservaron ${skipped} turno(s) con alumnos inscriptos (podés bloquearlos para notificar o eliminarlos individualmente con advertencia).`
        : `Se eliminaron ${deleted} turno(s) vacío(s) correctamente.`,
  };
}

export async function forceDeleteSlotByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const slotId = String(formData.get("slot_id") ?? "");
  const confirmed = formData.get("confirm_skip_email") === "on";

  if (!slotId) return { error: "Franja inválida." };
  if (!confirmed) {
    return {
      error:
        "Confirmá la casilla de advertencia para eliminar un turno con alumnos inscriptos sin enviar correo.",
    };
  }

  const { data: deletedBookings, error } = await supabase.rpc(
    "admin_force_delete_slot",
    { p_slot_id: slotId }
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  revalidatePath("/mis-clases");

  return {
    success: `Turno eliminado junto con ${deletedBookings ?? 0} reserva(s) pendiente(s) sin enviar notificación.`,
  };
}

export async function triggerPendingConfirmationsByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const rawCustomMinutes = formData.get("custom_lead_minutes");
  const customLeadMinutes =
    rawCustomMinutes !== null && String(rawCustomMinutes).trim() !== ""
      ? Number(rawCustomMinutes)
      : undefined;

  if (
    customLeadMinutes !== undefined &&
    (!Number.isInteger(customLeadMinutes) ||
      customLeadMinutes < 15 ||
      customLeadMinutes > 4320)
  ) {
    return {
      error: "El rango personalizado debe estar entre 15 y 4320 minutos (72 h).",
    };
  }

  const summary = await sendPendingConfirmations(supabase, {
    customLeadMinutes,
  });

  revalidatePath("/admin/horarios");

  if (summary.candidates === 0) {
    return {
      success: customLeadMinutes
        ? `No hay sesiones pendientes de recordatorio dentro de los próximos ${customLeadMinutes} min (${formatDurationMinutes(customLeadMinutes)}).`
        : "No hay sesiones dentro de la ventana de antelación configurada pendientes de recordatorio.",
    };
  }

  if (summary.skippedNoProvider > 0) {
    return {
      error: `Se detectaron ${summary.candidates} sesión(es) para notificar, pero falta configurar RESEND_API_KEY o SMTP en .env. Quedaron registradas en el historial.`,
    };
  }

  return {
    success: `Recordatorios procesados: ${summary.sent} enviado(s), ${summary.failed} fallido(s), ${summary.skippedNoEmail} alumno(s) sin correo.`,
  };
}

export async function deleteSingleEmptySlotByAdmin(formData: FormData) {
  const { supabase } = await requireAdmin();
  const slotId = String(formData.get("slot_id") ?? "");
  if (!slotId) return;

  // Solo permite eliminar sin advertencia si NO tiene reservas activas ni dictadas
  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("slot_id", slotId)
    .in("status", ["booked", "confirmed", "taught"]);

  if ((count ?? 0) > 0) return;

  await supabase.rpc("admin_force_delete_slot", { p_slot_id: slotId });
  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
}

export async function updateReminderSettingsByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const mode = String(formData.get("reminder_dispatch_mode") ?? "automatic");
  const rawMinutes = formData.get("confirmation_lead_minutes");
  const rawHours = formData.get("confirmation_lead_hours");
  const leadMinutes =
    rawMinutes !== null && String(rawMinutes).trim() !== ""
      ? Math.round(Number(rawMinutes))
      : Math.round(Number(rawHours ?? 2) * 60);

  if (mode !== "automatic" && mode !== "manual") {
    return { error: "Modo de envío inválido." };
  }
  if (!Number.isInteger(leadMinutes) || leadMinutes < 15 || leadMinutes > 2880) {
    return {
      error: "La antelación debe estar entre 15 y 2880 minutos (48 horas).",
    };
  }

  const { error } = await supabase
    .from("app_settings")
    .update({
      reminder_dispatch_mode: mode,
      confirmation_lead_minutes: leadMinutes,
    })
    .eq("id", 1);

  if (error) {
    return { error: "No se pudo guardar la configuración de notificaciones." };
  }

  revalidatePath("/admin/horarios");
  return {
    success:
      mode === "automatic"
        ? `Modo automático activado (${leadMinutes} min = ${formatDurationMinutes(leadMinutes)} antes de cada clase).`
        : `Modo manual activado (${leadMinutes} min = ${formatDurationMinutes(leadMinutes)} de antelación de referencia).`,
  };
}

export async function clearNotificationLogsByAdmin() {
  const { supabase } = await requireAdmin();
  await supabase
    .from("notification_logs")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  revalidatePath("/admin/horarios");
}

export async function sendSingleSessionReminderByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const sessionGroupId = String(formData.get("session_group_id") ?? "");
  if (!sessionGroupId) return { error: "Sesión inválida." };

  const { data } = await supabase
    .from("bookings")
    .select(
      `
      id,
      session_group_id,
      confirmation_token,
      modality,
      topic,
      slot:schedule_slots!bookings_slot_id_fkey (
        slot_date,
        start_time,
        end_time
      ),
      student:profiles!bookings_student_id_fkey (
        id,
        first_name,
        last_name,
        email
      ),
      subject:subjects!bookings_subject_id_fkey (
        name
      )
    `
    )
    .eq("session_group_id", sessionGroupId)
    .in("status", ["booked", "confirmed"]);

  const rows = (data ?? []) as unknown as {
    id: string;
    session_group_id: string;
    confirmation_token: string;
    modality: string;
    topic: string | null;
    slot: { slot_date: string; start_time: string; end_time: string } | null;
    student: {
      id: string;
      first_name: string | null;
      last_name: string | null;
      email: string | null;
    } | null;
    subject: { name: string } | null;
  }[];

  if (rows.length === 0) {
    return { error: "No se encontraron bloques activos para esta sesión." };
  }

  const sorted = [...rows].sort((a, b) =>
    (a.slot?.start_time ?? "").localeCompare(b.slot?.start_time ?? "")
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const email = first.student?.email?.trim();

  if (!email || !first.slot || !last.slot) {
    return {
      error: "Este alumno no tiene correo electrónico registrado para notificar.",
    };
  }

  const studentName =
    `${first.student?.first_name ?? ""} ${first.student?.last_name ?? ""}`.trim() ||
    "alumno";
  const subjectsSummary = Array.from(
    new Set(
      sorted
        .map((r) => r.subject?.name)
        .filter((n): n is string => Boolean(n))
    )
  ).join(", ");

  const baseUrl = getAppBaseUrl();
  const mail = buildConfirmationReminderEmail({
    studentName,
    slotDate: first.slot.slot_date,
    startTime: first.slot.start_time,
    endTime: last.slot.end_time,
    subjectsSummary: subjectsSummary || "Clase particular",
    modality: first.modality === "virtual" ? "virtual" : "presencial",
    topic: first.topic,
    confirmUrl: `${baseUrl}/api/confirmaciones/${first.confirmation_token}?action=confirm`,
    cancelUrl: `${baseUrl}/api/confirmaciones/${first.confirmation_token}?action=cancel`,
  });

  const result = await sendTransactionalEmail({
    to: email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });

  await supabase.from("notification_logs").insert({
    notification_type: "confirmation_reminder",
    recipient_email: email,
    student_id: first.student?.id ?? null,
    session_group_id: sessionGroupId,
    subject: mail.subject,
    status: result.status,
    provider: result.provider,
    error_message: result.errorMessage ?? null,
  });

  if (result.status === "sent") {
    await supabase
      .from("bookings")
      .update({ confirmation_sent_at: new Date().toISOString() })
      .eq("session_group_id", sessionGroupId);
    revalidatePath("/admin/horarios");
    return { success: `Recordatorio enviado a ${email}.` };
  }

  revalidatePath("/admin/horarios");
  return {
    error:
      result.errorMessage ??
      "No se pudo enviar el recordatorio. Revisá el historial de correos.",
  };
}

export async function markSessionTaughtByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const sessionGroupId = String(formData.get("session_group_id") ?? "");
  const amount = Number(formData.get("amount"));
  const note = String(formData.get("note") ?? "").trim();
  const taughtBookingIds = formData
    .getAll("taught_booking_ids")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const totalBlocks = Number(formData.get("total_blocks") ?? 0);

  if (!sessionGroupId) return { error: "Sesión inválida." };
  if (totalBlocks > 0 && taughtBookingIds.length === 0) {
    return {
      error:
        "Seleccioná al menos un bloque horario dictado. Si no asistió a ninguno, usá «No dictada».",
    };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      error:
        "Ingresá un monto mayor a 0. Si la clase no tiene cargo, usá No dictada.",
    };
  }

  const { error } = await supabase.rpc("admin_mark_session_taught", {
    p_session_group_id: sessionGroupId,
    p_amount: amount,
    p_note: note || undefined,
    p_taught_booking_ids:
      taughtBookingIds.length > 0 ? taughtBookingIds : undefined,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  revalidatePath("/admin/cuenta-corriente");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mis-clases");
  revalidatePath("/admin");

  const isPartial =
    totalBlocks > 1 &&
    taughtBookingIds.length > 0 &&
    taughtBookingIds.length < totalBlocks;

  return {
    success: isPartial
      ? `Se marcaron ${taughtBookingIds.length} de ${totalBlocks} bloques como Dictada y los restantes pasaron a No dictada.`
      : "Clase marcada como Dictada y cargo registrado.",
  };
}

export async function markSessionNotTaughtByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const sessionGroupId = String(formData.get("session_group_id") ?? "");
  if (!sessionGroupId) return { error: "Sesión inválida." };

  const { error } = await supabase.rpc("admin_mark_session_not_taught", {
    p_session_group_id: sessionGroupId,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/mis-clases");
  revalidatePath("/admin");
  return { success: "Clase marcada como No dictada (sin cargo)." };
}

export async function revertSessionStatusByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const sessionGroupId = String(formData.get("session_group_id") ?? "");
  if (!sessionGroupId) return { error: "Sesión inválida." };

  const { error } = await supabase.rpc("admin_revert_session_status", {
    p_session_group_id: sessionGroupId,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  revalidatePath("/admin/cuenta-corriente");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mis-clases");
  revalidatePath("/admin");
  return {
    success:
      "Estado revertido a Confirmado. Si había un cargo en Cuenta Corriente, fue eliminado automáticamente.",
  };
}

export async function addStudentToSlotByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();

  const slotIdsRaw = String(formData.get("slot_ids") ?? "");
  const fallbackSlotId = String(formData.get("slot_id") ?? "");
  const slotIds = slotIdsRaw
    ? slotIdsRaw.split(",").map((s) => s.trim()).filter(Boolean)
    : fallbackSlotId
      ? [fallbackSlotId]
      : [];

  const studentId = String(formData.get("student_id") ?? "");
  const subjectId = String(formData.get("subject_id") ?? "");
  const groupCode = String(formData.get("group_code") ?? "").trim();
  const topic = String(formData.get("topic") ?? "").trim();
  const isException = formData.get("is_exception") === "on";
  const modalityRaw = String(formData.get("modality") ?? "presencial").trim();
  const modality = modalityRaw === "virtual" ? "virtual" : "presencial";

  if (slotIds.length === 0 || !studentId || !subjectId) {
    return { error: "Seleccioná un alumno, una materia y al menos un bloque." };
  }

  const { error } = await supabase.rpc("admin_add_consecutive_bookings", {
    p_slot_ids: slotIds,
    p_student_id: studentId,
    p_subject_id: subjectId,
    p_group_code: groupCode || undefined,
    p_topic: topic || undefined,
    p_is_exception: isException,
    p_modality: modality,
  });

  if (error) {
    return { error: error.message };
  }

  // Notificación opcional al alumno (desactivada por defecto en app_settings)
  let notified = false;
  try {
    const { data: notifSettings } = await supabase
      .from("app_settings")
      .select("notify_student_on_admin_add")
      .eq("id", 1)
      .single();

    if (notifSettings?.notify_student_on_admin_add) {
      const [{ data: studentRow }, { data: slotRows }, { data: subjectRow }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("first_name, last_name, email")
            .eq("id", studentId)
            .maybeSingle(),
          supabase
            .from("schedule_slots")
            .select("slot_date, start_time, end_time")
            .in("id", slotIds)
            .order("start_time", { ascending: true }),
          supabase
            .from("subjects")
            .select("name")
            .eq("id", subjectId)
            .maybeSingle(),
        ]);

      if (studentRow?.email && slotRows && slotRows.length > 0) {
        const studentName =
          `${studentRow.first_name ?? ""} ${studentRow.last_name ?? ""}`.trim() ||
          studentRow.email;
        const mail = buildAdminAddedBookingEmail({
          studentName,
          subjectName: subjectRow?.name ?? "Clase particular",
          slotDateLabel: formatIsoDateLong(slotRows[0].slot_date),
          startTime: formatTimeShort(slotRows[0].start_time),
          endTime: formatTimeShort(slotRows[slotRows.length - 1].end_time),
          modality,
          classesUrl: `${getAppBaseUrl()}/mis-clases`,
        });
        const res = await sendTransactionalEmail({
          to: studentRow.email,
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
        });
        await supabase.from("notification_logs").insert({
          notification_type: "admin_added_booking",
          student_id: studentId,
          recipient_email: studentRow.email,
          subject: mail.subject,
          status: res.status,
          provider: res.provider ?? null,
          error_message: res.errorMessage ?? null,
        });
        notified = res.status === "sent";
      }
    }
  } catch {
    // No bloquear la inscripción si falla el correo opcional
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  revalidatePath("/mis-clases");
  revalidatePath("/admin");
  return {
    success: isException
      ? `Alumno agregado como excepción manual (${slotIds.length} bloque/s)${notified ? " · Correo enviado." : "."}`
      : `Alumno inscripto correctamente (${slotIds.length} bloque/s)${notified ? " · Correo enviado." : "."}`,
  };
}

export async function removeStudentBookingSessionByAdmin(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const { supabase } = await requireAdmin();
  const sessionGroupId = String(formData.get("session_group_id") ?? "").trim();

  if (!sessionGroupId) {
    return { error: "Sesión inválida." };
  }

  // Leer datos antes de borrar para notificación opcional
  const { data: sessionRows } = await supabase
    .from("bookings")
    .select(
      `
      id,
      slot:schedule_slots!bookings_slot_id_fkey (
        slot_date,
        start_time,
        end_time
      ),
      student:profiles!bookings_student_id_fkey (
        first_name,
        last_name,
        email
      ),
      subject:subjects!bookings_subject_id_fkey (
        name
      )
    `
    )
    .eq("session_group_id", sessionGroupId)
    .in("status", ["booked", "confirmed"]);

  const rows = (sessionRows ?? []) as unknown as Array<{
    id: string;
    slot: { slot_date: string; start_time: string; end_time: string } | null;
    student: {
      first_name: string | null;
      last_name: string | null;
      email: string | null;
    } | null;
    subject: { name: string } | null;
  }>;

  if (rows.length === 0) {
    return { error: "No se encontraron bloques activos para eliminar." };
  }

  const { error } = await supabase
    .from("bookings")
    .delete()
    .eq("session_group_id", sessionGroupId)
    .in("status", ["booked", "confirmed"]);

  if (error) {
    return { error: "No se pudo eliminar la reserva del alumno." };
  }

  // Notificación opcional al alumno (desactivada por defecto en app_settings)
  let notified = false;
  try {
    const { data: notifSettings } = await supabase
      .from("app_settings")
      .select("notify_student_on_admin_remove")
      .eq("id", 1)
      .single();

    const student = rows[0]?.student;
    const validSlots = rows
      .map((r) => r.slot)
      .filter(Boolean) as Array<{
      slot_date: string;
      start_time: string;
      end_time: string;
    }>;

    if (
      notifSettings?.notify_student_on_admin_remove &&
      student?.email &&
      validSlots.length > 0
    ) {
      validSlots.sort((a, b) => a.start_time.localeCompare(b.start_time));
      const subjects = Array.from(
        new Set(rows.map((r) => r.subject?.name).filter(Boolean))
      );
      const studentName =
        `${student.first_name ?? ""} ${student.last_name ?? ""}`.trim() ||
        student.email;

      const mail = buildAdminRemovedBookingEmail({
        studentName,
        subjectName: subjects.join(" / ") || "Clase particular",
        slotDateLabel: formatIsoDateLong(validSlots[0].slot_date),
        startTime: formatTimeShort(validSlots[0].start_time),
        endTime: formatTimeShort(validSlots[validSlots.length - 1].end_time),
        scheduleUrl: `${getAppBaseUrl()}/horarios`,
      });
      const res = await sendTransactionalEmail({
        to: student.email,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      });
      await supabase.from("notification_logs").insert({
        notification_type: "admin_removed_booking",
        session_group_id: sessionGroupId,
        recipient_email: student.email,
        subject: mail.subject,
        status: res.status,
        provider: res.provider ?? null,
        error_message: res.errorMessage ?? null,
      });
      notified = res.status === "sent";
    }
  } catch {
    // No bloquear la eliminación si falla el correo opcional
  }

  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  revalidatePath("/mis-clases");
  revalidatePath("/admin");

  return {
    success: `Reserva eliminada (${rows.length} bloque/s liberado/s)${
      notified ? " · Se notificó al alumno por correo." : "."
    }`,
  };
}
