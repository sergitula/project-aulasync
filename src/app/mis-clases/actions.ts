"use server";

import { revalidatePath } from "next/cache";
import { requireCompletedProfile } from "@/lib/auth/session";
import { notifyTeacherOfBookingChange } from "@/lib/email/teacher-notifications";

interface CancelSessionRow {
  status: string;
  modality: string;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
  } | null;
  subject: {
    name: string;
  } | null;
}

export async function cancelOwnBookingSessionAction(formData: FormData) {
  const { supabase, profile } = await requireCompletedProfile();
  const sessionGroupId = String(formData.get("session_group_id") ?? "");
  if (!sessionGroupId) return;

  // Leer datos de la sesión antes de cancelar para notificar al docente
  const { data: beforeRows } = await supabase
    .from("bookings")
    .select(
      `
      status,
      modality,
      slot:schedule_slots!bookings_slot_id_fkey (
        slot_date,
        start_time,
        end_time
      ),
      subject:subjects!bookings_subject_id_fkey (
        name
      )
    `
    )
    .eq("session_group_id", sessionGroupId)
    .in("status", ["booked", "confirmed"]);

  await supabase.rpc("cancel_own_booking_session", {
    p_session_group_id: sessionGroupId,
  });

  const typed = (beforeRows ?? []) as unknown as CancelSessionRow[];
  const slots = typed.map((r) => r.slot).filter(Boolean) as Array<{
    slot_date: string;
    start_time: string;
    end_time: string;
  }>;

  if (slots.length > 0) {
    slots.sort((a, b) => a.start_time.localeCompare(b.start_time));
    const subjects = Array.from(
      new Set(typed.map((r) => r.subject?.name).filter(Boolean))
    );
    const wasConfirmed = typed.some((r) => r.status === "confirmed");
    const modality =
      typed[0]?.modality === "virtual" ? ("virtual" as const) : ("presencial" as const);
    const studentName =
      `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() ||
      profile.email ||
      "Alumno";

    await notifyTeacherOfBookingChange(supabase, {
      eventType: "cancelled",
      studentName,
      studentEmail: profile.email,
      subjectName: subjects.join(" / ") || "Clase particular",
      slotDate: slots[0].slot_date,
      startTime: slots[0].start_time,
      endTime: slots[slots.length - 1].end_time,
      modality,
      wasConfirmed,
    });
  }

  revalidatePath("/mis-clases");
  revalidatePath("/horarios");
  revalidatePath("/admin/horarios");
  revalidatePath("/admin");
}
