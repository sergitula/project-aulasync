import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import {
  addDaysIso,
  getNowTimeShortInTimeZone,
  getTodayIsoInTimeZone,
} from "@/lib/date-utils";
import { getActiveEmailProviderName } from "@/lib/email/mailer";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import {
  ScheduleAdminClient,
  type AdminSlotWithBookings,
} from "./schedule-admin-client";

async function AdminScheduleContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const { data: settings } = await supabase
    .from("app_settings")
    .select("*")
    .eq("id", 1)
    .single();

  const effectiveSettings = settings ?? {
    id: 1,
    last_cron_run_at: null,
    default_capacity_mode: "strict" as const,
    default_mixed_capacity: 2,
    confirmation_lead_minutes: 120,
    notify_student_on_admin_add: false,
    notify_student_on_admin_remove: false,
    reminder_dispatch_mode: "automatic",
    earnings_reset_at: null,
    teacher_display_name: "Franco Tula",
    teacher_notification_email: null,
    teacher_notify_on_booking_changes: true,
    teacher_reminder_enabled: false,
    teacher_reminder_lead_minutes: 30,
    teacher_whatsapp: null,
    timezone: "America/Argentina/Buenos_Aires",
    currency: "ARS",
    student_booking_enabled: true,
    recess_enabled: false,
    recess_return_date: null,
    recess_message: null,
    maintenance_enabled: false,
    maintenance_message: null,
    updated_at: new Date().toISOString(),
  };

  const todayIso = getTodayIsoInTimeZone(effectiveSettings.timezone);
  const nowTimeShort = getNowTimeShortInTimeZone(effectiveSettings.timezone);
  const fromIso = addDaysIso(todayIso, -7);
  const toIso = addDaysIso(todayIso, 21);

  const [
    templatesRes,
    slotsRes,
    subjectsRes,
    studentsRes,
    logsRes,
    baseRateRes,
  ] = await Promise.all([
    supabase
      .from("schedule_templates")
      .select("*")
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("schedule_slots")
      .select(
        `
        id,
        slot_date,
        start_time,
        end_time,
        shift,
        capacity_mode,
        max_mixed_capacity,
        is_blocked,
        blocked_reason,
        bookings (
          id,
          session_group_id,
          confirmation_sent_at,
          status,
          modality,
          group_code,
          topic,
          is_admin_exception,
          student:profiles!bookings_student_id_fkey (
            id,
            first_name,
            last_name,
            email,
            whatsapp
          ),
          subject:subjects!bookings_subject_id_fkey (
            id,
            name
          )
        )
      `
      )
      .gte("slot_date", fromIso)
      .lte("slot_date", toIso)
      .order("slot_date", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("subjects")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("profiles")
      .select("*")
      .eq("role", "student")
      .eq("is_active", true)
      .order("last_name", { ascending: true, nullsFirst: false }),
    supabase
      .from("notification_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("pricing_items")
      .select("id, title, item_type, price_amount, is_default_base_rate")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  const slots = (slotsRes.data ?? []) as unknown as AdminSlotWithBookings[];
  const emailProvider = getActiveEmailProviderName();
  const pricingItems = (baseRateRes.data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    item_type: item.item_type,
    price_amount: Number(item.price_amount),
    is_default_base_rate: item.is_default_base_rate,
  }));
  const explicitBase = pricingItems.find((p) => p.is_default_base_rate);
  const fallbackBase = pricingItems.find((p) => p.item_type === "single_class");
  const defaultBaseRate =
    explicitBase?.price_amount ?? fallbackBase?.price_amount ?? null;

  // Mapear monto efectivamente cobrado desde ledger_entries por session_group_id
  const bookingToSession = new Map<string, string>();
  for (const sl of slots) {
    for (const bk of sl.bookings) {
      if (bk.status === "taught") {
        bookingToSession.set(bk.id, bk.session_group_id);
      }
    }
  }
  const taughtBookingIds = Array.from(bookingToSession.keys());
  const chargeBySession: Record<string, number> = {};

  if (taughtBookingIds.length > 0) {
    const { data: charges } = await supabase
      .from("ledger_entries")
      .select("booking_id, amount")
      .eq("entry_type", "charge")
      .in("booking_id", taughtBookingIds);

    for (const ch of charges ?? []) {
      if (!ch.booking_id) continue;
      const sessionId = bookingToSession.get(ch.booking_id);
      if (sessionId) {
        chargeBySession[sessionId] = Number(ch.amount);
      }
    }
  }

  return (
    <>
      <AppNavbar role="admin" profileCompleted activePath="/admin/horarios" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Agenda y plantilla semanal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Administrá tus franjas de mañana y tarde, modalidad de cupo,
            bloqueos, eliminaciones y marcación de clases dictadas.
          </p>
        </div>

        <ScheduleAdminClient
          settings={effectiveSettings}
          templates={templatesRes.data ?? []}
          slots={slots}
          subjects={subjectsRes.data ?? []}
          students={studentsRes.data ?? []}
          notificationLogs={logsRes.data ?? []}
          emailProvider={emailProvider}
          defaultBaseRate={defaultBaseRate}
          pricingItems={pricingItems}
          chargeBySession={chargeBySession}
          todayIso={todayIso}
          nowTimeShort={nowTimeShort}
        />
      </main>
    </>
  );
}

export default function AdminSchedulePage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="calendar"
          title="Cargando agenda docente..."
          subtitle="Obteniendo turnos y plantilla semanal"
        />
      }
    >
      <AdminScheduleContent />
    </Suspense>
  );
}
