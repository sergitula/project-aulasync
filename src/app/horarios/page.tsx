import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth/session";
import { getAdminViewAsStudent } from "@/lib/auth/view-mode";
import {
  addDaysIso,
  getNowTimeShortInTimeZone,
  getTodayIsoInTimeZone,
} from "@/lib/date-utils";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { ScheduleGridClient } from "./schedule-grid-client";

async function PublicScheduleContent() {
  await connection();
  const [{ supabase, user, profile }, adminViewAsStudent] = await Promise.all([
    getCurrentSessionProfile(),
    getAdminViewAsStudent(),
  ]);

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone")
    .eq("id", 1)
    .single();

  const timeZone = settings?.timezone ?? "America/Argentina/Buenos_Aires";
  const todayIso = getTodayIsoInTimeZone(timeZone);
  const nowTimeShort = getNowTimeShortInTimeZone(timeZone);
  const toIso = addDaysIso(todayIso, 14);

  const [availabilityRes, subjectsRes, myBookingsRes] = await Promise.all([
    supabase.rpc("get_public_schedule_availability", {
      p_from: todayIso,
      p_to: toIso,
    }),
    supabase
      .from("subjects")
      .select("id, name")
      .eq("is_active", true)
      .order("name", { ascending: true }),
    profile
      ? supabase
          .from("bookings")
          .select(
            `
            slot_id,
            session_group_id,
            modality,
            topic,
            group_code,
            subject:subjects!bookings_subject_id_fkey (
              name
            )
          `
          )
          .eq("student_id", profile.id)
          .in("status", ["booked", "confirmed"])
      : Promise.resolve({
          data: [],
        }),
  ]);

  const isRealAdmin = profile?.role === "admin";
  const isAdminPreview = isRealAdmin && !adminViewAsStudent;
  const role = !user
    ? "guest"
    : isAdminPreview
      ? "admin"
      : "student";

  const upcomingSlots = (availabilityRes.data ?? []).filter(
    (s) =>
      s.slot_date > todayIso ||
      (s.slot_date === todayIso && s.end_time.slice(0, 5) > nowTimeShort)
  );

  const myBookings = (
    (myBookingsRes.data ?? []) as unknown as {
      slot_id: string;
      session_group_id: string;
      modality: string;
      topic: string | null;
      group_code: string | null;
      subject: { name: string } | null;
    }[]
  ).map((b) => ({
    slot_id: b.slot_id,
    session_group_id: b.session_group_id,
    modality: b.modality === "virtual" ? ("virtual" as const) : ("presencial" as const),
    topic: b.topic,
    group_code: b.group_code,
    subject_name: b.subject?.name ?? null,
  }));

  return (
    <>
      <AppNavbar
        role={role}
        profileCompleted={Boolean(profile?.profile_completed)}
        activePath="/horarios"
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Disponibilidad de horarios
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Turnos disponibles para los próximos 14 días. La reserva no genera
            cargo hasta que la clase sea dictada.
          </p>
        </div>

        <ScheduleGridClient
          slots={upcomingSlots}
          subjects={subjectsRes.data ?? []}
          isAuthenticated={Boolean(user)}
          isAdmin={isAdminPreview}
          profileCompleted={Boolean(profile?.profile_completed)}
          canBook={
            profile
              ? isRealAdmin
                ? adminViewAsStudent
                : Boolean(profile.can_book)
              : false
          }
          myBookings={isAdminPreview ? [] : myBookings}
        />
      </main>
    </>
  );
}

export default function PublicSchedulePage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="calendar"
          title="Cargando horarios..."
          subtitle="Consultando disponibilidad en tiempo real"
        />
      }
    >
      <PublicScheduleContent />
    </Suspense>
  );
}
