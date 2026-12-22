import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  addDaysIso,
  formatIsoDateLong,
  formatTimeShort,
  getTodayIsoInTimeZone,
} from "@/lib/date-utils";
import { getAppBaseUrl, sendTransactionalEmail } from "./mailer";
import {
  buildTeacherBookingChangeEmail,
  buildTeacherClassReminderEmail,
} from "./templates";

function getNowInTimeZoneParts(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());

  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return {
    dateIso: `${map.year}-${map.month}-${map.day}`,
    minutesOfDay: Number(map.hour) * 60 + Number(map.minute),
  };
}

function diffMinutesFromNow(
  nowDateIso: string,
  nowMin: number,
  targetDateIso: string,
  targetTime: string
): number {
  const [ny, nm, nd] = nowDateIso.split("-").map(Number);
  const [ty, tm, td] = targetDateIso.split("-").map(Number);
  const dayDiff =
    (Date.UTC(ty, tm - 1, td) - Date.UTC(ny, nm - 1, nd)) / (1000 * 60 * 60 * 24);
  const [th, tmin] = targetTime.slice(0, 5).split(":").map(Number);
  return dayDiff * 1440 + (th * 60 + tmin) - nowMin;
}

export async function notifyTeacherOfBookingChange(
  supabase: SupabaseClient<Database>,
  params: {
    eventType: "booked" | "cancelled";
    studentName: string;
    studentEmail?: string | null;
    subjectName: string;
    slotDate: string;
    startTime: string;
    endTime: string;
    modality?: "presencial" | "virtual";
    wasConfirmed?: boolean;
  }
): Promise<void> {
  try {
    const { data: settings } = await supabase
      .from("app_settings")
      .select(
        "timezone, teacher_notification_email, teacher_notify_on_booking_changes"
      )
      .eq("id", 1)
      .single();

    if (
      !settings?.teacher_notify_on_booking_changes ||
      !settings.teacher_notification_email?.trim()
    ) {
      return;
    }

    const timeZone = settings.timezone || "America/Argentina/Buenos_Aires";
    const now = getNowInTimeZoneParts(timeZone);
    const diffMins = diffMinutesFromNow(
      now.dateIso,
      now.minutesOfDay,
      params.slotDate,
      params.startTime
    );
    const isUrgent = params.slotDate === now.dateIso || (diffMins >= 0 && diffMins <= 720);

    const agendaUrl = `${getAppBaseUrl()}/admin/horarios`;
    const mail = buildTeacherBookingChangeEmail({
      eventType: params.eventType,
      isUrgent,
      studentName: params.studentName,
      studentEmail: params.studentEmail,
      subjectName: params.subjectName,
      slotDateLabel: formatIsoDateLong(params.slotDate),
      startTime: formatTimeShort(params.startTime),
      endTime: formatTimeShort(params.endTime),
      modality: params.modality,
      wasConfirmed: params.wasConfirmed,
      agendaUrl,
    });

    const res = await sendTransactionalEmail({
      to: settings.teacher_notification_email.trim(),
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });

    await supabase.from("notification_logs").insert({
      notification_type: "teacher_booking_change",
      recipient_email: settings.teacher_notification_email.trim(),
      subject: mail.subject,
      status: res.status,
      provider: res.provider ?? null,
      error_message: res.errorMessage ?? null,
    });
  } catch {
    // No bloquear el flujo del alumno si falla SMTP
  }
}

export interface TeacherRemindersSummary {
  enabled: boolean;
  candidates: number;
  sent: number;
  skippedNoEmail: boolean;
  skippedNoProvider: number;
  failed: number;
}

interface TeacherReminderBookingRow {
  id: string;
  session_group_id: string;
  status: string;
  modality: string;
  teacher_reminder_sent_at: string | null;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
  } | null;
  student: {
    first_name: string | null;
    last_name: string | null;
  } | null;
  subject: {
    name: string;
  } | null;
}

export async function sendTeacherUpcomingReminders(
  supabase: SupabaseClient<Database>,
  options?: { forceRun?: boolean }
): Promise<TeacherRemindersSummary> {
  const { data: settings } = await supabase
    .from("app_settings")
    .select(
      "timezone, teacher_notification_email, teacher_reminder_enabled, teacher_reminder_lead_minutes"
    )
    .eq("id", 1)
    .single();

  const enabled = Boolean(settings?.teacher_reminder_enabled);
  const teacherEmail = settings?.teacher_notification_email?.trim() || "";
  const leadMinutes = Math.max(5, settings?.teacher_reminder_lead_minutes ?? 30);
  const timeZone = settings?.timezone || "America/Argentina/Buenos_Aires";

  if (!enabled && !options?.forceRun) {
    return {
      enabled: false,
      candidates: 0,
      sent: 0,
      skippedNoEmail: false,
      skippedNoProvider: 0,
      failed: 0,
    };
  }

  if (!teacherEmail) {
    return {
      enabled,
      candidates: 0,
      sent: 0,
      skippedNoEmail: true,
      skippedNoProvider: 0,
      failed: 0,
    };
  }

  const todayIso = getTodayIsoInTimeZone(timeZone);
  const tomorrowIso = addDaysIso(todayIso, 2);
  const now = getNowInTimeZoneParts(timeZone);

  const { data: rows } = await supabase
    .from("bookings")
    .select(
      `
      id,
      session_group_id,
      status,
      modality,
      teacher_reminder_sent_at,
      slot:schedule_slots!bookings_slot_id_fkey!inner (
        slot_date,
        start_time,
        end_time
      ),
      student:profiles!bookings_student_id_fkey (
        first_name,
        last_name
      ),
      subject:subjects!bookings_subject_id_fkey (
        name
      )
    `
    )
    .in("status", ["booked", "confirmed"])
    .is("teacher_reminder_sent_at", null)
    .gte("slot.slot_date", todayIso)
    .lte("slot.slot_date", tomorrowIso);

  const typed = (rows ?? []) as unknown as TeacherReminderBookingRow[];

  // Agrupar por session_group_id
  const groups = new Map<
    string,
    {
      bookingIds: string[];
      slotDate: string;
      startTimes: string[];
      endTimes: string[];
      studentName: string;
      subjects: Set<string>;
      modality: "presencial" | "virtual";
      isConfirmed: boolean;
    }
  >();

  for (const row of typed) {
    if (!row.slot) continue;
    const key = row.session_group_id || row.id;
    const studentName = row.student
      ? `${row.student.first_name ?? ""} ${row.student.last_name ?? ""}`.trim() ||
        "Alumno"
      : "Alumno";
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        bookingIds: [row.id],
        slotDate: row.slot.slot_date,
        startTimes: [row.slot.start_time],
        endTimes: [row.slot.end_time],
        studentName,
        subjects: new Set(row.subject?.name ? [row.subject.name] : []),
        modality: row.modality === "virtual" ? "virtual" : "presencial",
        isConfirmed: row.status === "confirmed",
      });
    } else {
      existing.bookingIds.push(row.id);
      existing.startTimes.push(row.slot.start_time);
      existing.endTimes.push(row.slot.end_time);
      if (row.subject?.name) existing.subjects.add(row.subject.name);
      if (row.status === "confirmed") existing.isConfirmed = true;
    }
  }

  const summary: TeacherRemindersSummary = {
    enabled,
    candidates: 0,
    sent: 0,
    skippedNoEmail: false,
    skippedNoProvider: 0,
    failed: 0,
  };

  const agendaUrl = `${getAppBaseUrl()}/admin/horarios`;

  for (const [, session] of groups.entries()) {
    const startTime = session.startTimes.sort()[0] ?? "00:00:00";
    const endTime =
      session.endTimes.sort()[session.endTimes.length - 1] ?? "00:00:00";
    const diffMins = diffMinutesFromNow(
      now.dateIso,
      now.minutesOfDay,
      session.slotDate,
      startTime
    );

    if (diffMins < -5 || diffMins > leadMinutes) {
      continue;
    }

    summary.candidates += 1;

    const mail = buildTeacherClassReminderEmail({
      studentName: session.studentName,
      subjectName: Array.from(session.subjects).join(" / ") || "Clase particular",
      slotDateLabel: formatIsoDateLong(session.slotDate),
      startTime: formatTimeShort(startTime),
      endTime: formatTimeShort(endTime),
      modality: session.modality,
      isConfirmed: session.isConfirmed,
      leadMinutes,
      agendaUrl,
    });

    // Reclamo atómico previo: evita duplicados si el cron y el botón manual se ejecutan a la vez
    const claimedAt = new Date().toISOString();
    const { data: claimedRows, error: claimError } = await supabase
      .from("bookings")
      .update({ teacher_reminder_sent_at: claimedAt })
      .in("id", session.bookingIds)
      .is("teacher_reminder_sent_at", null)
      .select("id");

    if (claimError || !claimedRows || claimedRows.length === 0) {
      continue;
    }

    const claimedIds = claimedRows.map((r) => r.id);

    const res = await sendTransactionalEmail({
      to: teacherEmail,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });

    await supabase.from("notification_logs").insert({
      notification_type: "teacher_class_reminder",
      recipient_email: teacherEmail,
      subject: mail.subject,
      status: res.status,
      provider: res.provider ?? null,
      error_message: res.errorMessage ?? null,
    });

    if (res.status === "sent") {
      summary.sent += 1;
    } else {
      await supabase
        .from("bookings")
        .update({ teacher_reminder_sent_at: null })
        .in("id", claimedIds);

      if (res.status === "skipped_no_provider") {
        summary.skippedNoProvider += 1;
      } else {
        summary.failed += 1;
      }
    }
  }

  return summary;
}
