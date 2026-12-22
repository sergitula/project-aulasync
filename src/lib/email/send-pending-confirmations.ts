import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { addDaysIso, getTodayIsoInTimeZone } from "@/lib/date-utils";
import { getAppBaseUrl, sendTransactionalEmail } from "./mailer";
import { buildConfirmationReminderEmail } from "./templates";

interface PendingBookingRow {
  id: string;
  session_group_id: string;
  confirmation_token: string;
  confirmation_sent_at: string | null;
  modality: string;
  topic: string | null;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
  } | null;
  student: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  } | null;
  subject: {
    name: string;
  } | null;
}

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

export interface PendingConfirmationsSummary {
  candidates: number;
  sent: number;
  skippedNoProvider: number;
  failed: number;
  skippedNoEmail: number;
}

export async function sendPendingConfirmations(
  supabase: SupabaseClient<Database>,
  options?: { ignoreLeadWindow?: boolean; customLeadMinutes?: number }
): Promise<PendingConfirmationsSummary> {
  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone, confirmation_lead_minutes")
    .eq("id", 1)
    .single();

  const timezone = settings?.timezone ?? "America/Argentina/Buenos_Aires";
  const configuredLeadMinutes = settings?.confirmation_lead_minutes ?? 120;
  const effectiveLeadMinutes =
    options?.customLeadMinutes && options.customLeadMinutes > 0
      ? options.customLeadMinutes
      : configuredLeadMinutes;
  const todayIso = getTodayIsoInTimeZone(timezone);
  const lookaheadDays = Math.max(2, Math.ceil(effectiveLeadMinutes / 1440) + 1);
  const maxDateIso = addDaysIso(todayIso, lookaheadDays);
  const nowParts = getNowInTimeZoneParts(timezone);

  const { data } = await supabase
    .from("bookings")
    .select(
      `
      id,
      session_group_id,
      confirmation_token,
      confirmation_sent_at,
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
    .in("status", ["booked", "confirmed"])
    .is("confirmation_sent_at", null);

  const rows = ((data ?? []) as unknown as PendingBookingRow[]).filter(
    (r) =>
      r.slot &&
      r.slot.slot_date >= todayIso &&
      r.slot.slot_date <= maxDateIso
  );

  // Agrupar por session_group_id → 1 solo correo por sesión
  const bySession = new Map<string, PendingBookingRow[]>();
  for (const row of rows) {
    const list = bySession.get(row.session_group_id) ?? [];
    list.push(row);
    bySession.set(row.session_group_id, list);
  }

  const baseUrl = getAppBaseUrl();
  const summary: PendingConfirmationsSummary = {
    candidates: 0,
    sent: 0,
    skippedNoProvider: 0,
    failed: 0,
    skippedNoEmail: 0,
  };

  for (const [sessionId, group] of bySession.entries()) {
    const sorted = [...group].sort((a, b) =>
      (a.slot?.start_time ?? "").localeCompare(b.slot?.start_time ?? "")
    );
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (!first.slot || !last.slot) continue;

    const minsUntilStart = diffMinutesFromNow(
      nowParts.dateIso,
      nowParts.minutesOfDay,
      first.slot.slot_date,
      first.slot.start_time
    );

    if (minsUntilStart <= 0) continue;
    if (!options?.ignoreLeadWindow && minsUntilStart > effectiveLeadMinutes)
      continue;

    summary.candidates += 1;

    const email = first.student?.email?.trim();
    if (!email) {
      summary.skippedNoEmail += 1;
      continue;
    }

    const studentName =
      `${first.student?.first_name ?? ""} ${first.student?.last_name ?? ""}`.trim() ||
      "alumno";
    const subjectsSummary = Array.from(
      new Set(
        sorted
          .map((item) => item.subject?.name)
          .filter((name): name is string => Boolean(name))
      )
    ).join(", ");

    const confirmUrl = `${baseUrl}/api/confirmaciones/${first.confirmation_token}?action=confirm`;
    const cancelUrl = `${baseUrl}/api/confirmaciones/${first.confirmation_token}?action=cancel`;

    const mail = buildConfirmationReminderEmail({
      studentName,
      slotDate: first.slot.slot_date,
      startTime: first.slot.start_time,
      endTime: last.slot.end_time,
      subjectsSummary: subjectsSummary || "Clase particular",
      modality: first.modality === "virtual" ? "virtual" : "presencial",
      topic: first.topic,
      confirmUrl,
      cancelUrl,
    });

    // Reclamo atómico previo: evita duplicados si el cron y un envío manual coinciden al mismo segundo
    const claimedAt = new Date().toISOString();
    const { data: claimedRows, error: claimError } = await supabase
      .from("bookings")
      .update({ confirmation_sent_at: claimedAt })
      .eq("session_group_id", sessionId)
      .is("confirmation_sent_at", null)
      .select("id");

    if (claimError || !claimedRows || claimedRows.length === 0) {
      continue;
    }

    const claimedIds = claimedRows.map((r) => r.id);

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
      session_group_id: sessionId,
      subject: mail.subject,
      status: result.status,
      provider: result.provider,
      error_message: result.errorMessage ?? null,
    });

    if (result.status === "sent") {
      summary.sent += 1;
    } else {
      // Revertir el reclamo si el envío no se concretó para permitir reintento posterior
      await supabase
        .from("bookings")
        .update({ confirmation_sent_at: null })
        .in("id", claimedIds);

      if (result.status === "skipped_no_provider") {
        summary.skippedNoProvider += 1;
      } else {
        summary.failed += 1;
      }
    }
  }

  return summary;
}
