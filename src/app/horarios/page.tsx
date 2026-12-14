import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth/session";
import {
  addDaysIso,
  getNowTimeShortInTimeZone,
  getTodayIsoInTimeZone,
} from "@/lib/date-utils";
import { AppNavbar } from "@/components/app-navbar";
import { ScheduleGridClient } from "./schedule-grid-client";

async function PublicScheduleContent() {
  await connection();
  const { supabase, user, profile } = await getCurrentSessionProfile();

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
          .select("slot_id, session_group_id")
          .eq("student_id", profile.id)
          .in("status", ["booked", "confirmed"])
      : Promise.resolve({
          data: [] as { slot_id: string; session_group_id: string }[],
        }),
  ]);

  const role = !user ? "guest" : profile?.role === "admin" ? "admin" : "student";

  const upcomingSlots = (availabilityRes.data ?? []).filter(
    (s) =>
      s.slot_date > todayIso ||
      (s.slot_date === todayIso && s.end_time.slice(0, 5) > nowTimeShort)
  );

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
          profileCompleted={Boolean(profile?.profile_completed)}
          myBookings={myBookingsRes.data ?? []}
        />
      </main>
    </>
  );
}

export default function PublicSchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-5xl px-4 py-10">
          <div className="h-10 w-64 rounded-lg bg-slate-100" />
          <div className="mt-6 h-80 rounded-2xl bg-slate-100" />
        </div>
      }
    >
      <PublicScheduleContent />
    </Suspense>
  );
}
