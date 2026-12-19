import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getTodayIsoInTimeZone } from "@/lib/date-utils";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import {
  StudentsManager,
  type StudentWithActivity,
} from "./students-manager";

async function AdminStudentsContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const [studentsRes, bookingsRes, ledgerRes, linksRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("role", "student")
      .order("last_name", { ascending: true, nullsFirst: false }),
    supabase
      .from("bookings")
      .select(
        `
        student_id,
        status,
        created_at,
        slot:schedule_slots!bookings_slot_id_fkey (
          slot_date
        )
      `
      ),
    supabase.from("ledger_entries").select("student_id, occurred_at"),
    supabase
      .from("parent_student_links")
      .select("id, parent_id, student_id, relationship_label"),
  ]);

  const students = studentsRes.data ?? [];
  const bookings = (bookingsRes.data ?? []) as unknown as {
    student_id: string;
    status: string;
    created_at: string;
    slot: { slot_date: string } | null;
  }[];
  const ledgerEntries = ledgerRes.data ?? [];

  const statsMap = new Map<
    string,
    {
      lastMs: number;
      hasTaught: boolean;
      hasLedger: boolean;
      activeBookings: number;
      totalBookings: number;
    }
  >();

  for (const s of students) {
    statsMap.set(s.id, {
      lastMs: new Date(s.created_at).getTime(),
      hasTaught: false,
      hasLedger: false,
      activeBookings: 0,
      totalBookings: 0,
    });
  }

  for (const b of bookings) {
    const st = statsMap.get(b.student_id);
    if (!st) continue;
    st.totalBookings += 1;
    if (b.status === "taught") st.hasTaught = true;
    if (b.status === "booked" || b.status === "confirmed") {
      st.activeBookings += 1;
    }
    const slotMs = b.slot?.slot_date
      ? new Date(`${b.slot.slot_date}T12:00:00Z`).getTime()
      : 0;
    const createdMs = new Date(b.created_at).getTime();
    st.lastMs = Math.max(st.lastMs, slotMs, createdMs);
  }

  for (const l of ledgerEntries) {
    const st = statsMap.get(l.student_id);
    if (!st) continue;
    st.hasLedger = true;
    const occMs = new Date(l.occurred_at).getTime();
    st.lastMs = Math.max(st.lastMs, occMs);
  }

  const todayIso = getTodayIsoInTimeZone("America/Argentina/Buenos_Aires");
  const nowMs = new Date(`${todayIso}T23:59:59Z`).getTime();
  const nameById = new Map<string, string>();
  for (const s of students) {
    const full = `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim();
    nameById.set(s.id, full || s.email || "Alumno");
  }

  const linksByParent = new Map<
    string,
    Array<{ linkId: string; studentId: string; studentName: string; label: string }>
  >();
  for (const lk of linksRes.data ?? []) {
    const arr = linksByParent.get(lk.parent_id) ?? [];
    arr.push({
      linkId: lk.id,
      studentId: lk.student_id,
      studentName: nameById.get(lk.student_id) ?? "Alumno",
      label: lk.relationship_label,
    });
    linksByParent.set(lk.parent_id, arr);
  }

  const enrichedStudents: StudentWithActivity[] = students.map((profile) => {
    const st = statsMap.get(profile.id);
    const lastMs = st?.lastMs ?? new Date(profile.created_at).getTime();
    const diffMs = Math.max(0, nowMs - lastMs);
    const daysInactive = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hasTaught = st?.hasTaught ?? false;
    const hasLedger = st?.hasLedger ?? false;

    return {
      profile,
      lastActivityIso: new Date(lastMs).toISOString(),
      daysInactive,
      hasTaught,
      hasLedger,
      activeBookings: st?.activeBookings ?? 0,
      totalBookings: st?.totalBookings ?? 0,
      canHardDelete: !hasTaught && !hasLedger,
      linkedChildren: linksByParent.get(profile.id) ?? [],
    };
  });

  return (
    <>
      <AppNavbar role="admin" profileCompleted activePath="/admin/alumnos" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Alumnos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Editá los datos reales de tus alumnos, controlá su período de
            inactividad, registrá alumnos manuales o gestioná bajas y
            eliminaciones.
          </p>
        </div>

        <StudentsManager students={enrichedStudents} />
      </main>
    </>
  );
}

export default function AdminStudentsPage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="students"
          title="Cargando padrón de alumnos..."
          subtitle="Obteniendo perfiles y estados de alta"
        />
      }
    >
      <AdminStudentsContent />
    </Suspense>
  );
}
