import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth/session";
import { getAdminViewAsStudent } from "@/lib/auth/view-mode";
import { resolveEffectiveStudentContext } from "@/lib/auth/linked-students";
import {
  addDaysIso,
  getNowTimeShortInTimeZone,
  getTodayIsoInTimeZone,
} from "@/lib/date-utils";
import { AppNavbar } from "@/components/app-navbar";
import { LinkedStudentBanner } from "@/components/linked-student-banner";
import { PageLoadingState } from "@/components/page-loading-state";
import { ScheduleGridClient } from "./schedule-grid-client";

async function PublicScheduleContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ hijo?: string }>;
}) {
  await connection();
  const [{ supabase, user, profile }, adminViewAsStudent, searchParams] =
    await Promise.all([
      getCurrentSessionProfile(),
      getAdminViewAsStudent(),
      searchParamsPromise,
    ]);

  const studentCtx = profile
    ? await resolveEffectiveStudentContext(supabase, profile, searchParams?.hijo)
    : null;
  const effectiveStudentId = studentCtx?.targetStudent.id ?? profile?.id ?? null;

  const { data: settings } = await supabase
    .from("app_settings")
    .select(
      "timezone, student_booking_enabled, recess_enabled, recess_return_date, recess_message, teacher_display_name, teacher_whatsapp"
    )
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
    effectiveStudentId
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
          .eq("student_id", effectiveStudentId)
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

        {studentCtx?.isParentMode ? (
          <LinkedStudentBanner
            basePath="/horarios"
            linkedStudents={studentCtx.linkedStudents}
            activeStudentId={studentCtx.targetStudent.id}
            activeStudentName={studentCtx.targetStudent.name}
          />
        ) : null}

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
                : Boolean(studentCtx?.targetStudent.canBook)
              : false
          }
          targetStudentId={
            studentCtx?.isParentMode ? studentCtx.targetStudent.id : undefined
          }
          myBookings={isAdminPreview ? [] : myBookings}
          studentBookingEnabled={settings?.student_booking_enabled ?? true}
          recessEnabled={Boolean(settings?.recess_enabled)}
          recessReturnDate={settings?.recess_return_date ?? null}
          recessMessage={settings?.recess_message ?? null}
          teacherName={settings?.teacher_display_name ?? "Franco Tula"}
          teacherWhatsapp={settings?.teacher_whatsapp ?? null}
        />
      </main>
    </>
  );
}

export default function PublicSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ hijo?: string }>;
}) {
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
      <PublicScheduleContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
