import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  LuArrowRight,
  LuBookOpen,
  LuCalendarDays,
  LuCircleCheck,
  LuClock,
  LuFileSpreadsheet,
  LuSettings,
  LuTag,
  LuTrendingUp,
  LuTriangleAlert,
  LuUsers,
  LuWallet,
} from "react-icons/lu";
import { requireAdmin } from "@/lib/auth/session";
import {
  addDaysIso,
  formatDurationMinutes,
  formatIsoDateLong,
  formatTimeShort,
  getNowTimeShortInTimeZone,
  getTodayIsoInTimeZone,
  timeToMinutes,
} from "@/lib/date-utils";
import { formatCurrency } from "@/lib/format-currency";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { UpcomingSessionNotifyButton } from "./upcoming-session-notify-button";

interface ActiveBookingRow {
  id: string;
  session_group_id: string;
  status: string;
  modality: string | null;
  confirmation_sent_at: string | null;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
    is_blocked: boolean;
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

interface TaughtBookingRow {
  session_group_id: string;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
  } | null;
}

interface GroupedSessionSummary {
  sessionGroupId: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  totalMinutes: number;
  status: "booked" | "confirmed";
  confirmationSentAt: string | null;
  hasStudentEmail: boolean;
  modality: "presencial" | "virtual";
  studentName: string;
  subjectLabel: string;
  isPast: boolean;
}

function formatHoursCompact(totalMinutes: number): string {
  const hours = totalMinutes / 60;
  if (Number.isInteger(hours)) return `${hours} hs`;
  return `${hours.toFixed(1).replace(".", ",")} hs`;
}

function getIsoDateInTimeZone(isoTimestamp: string, timeZone: string): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp.slice(0, 10);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dt);
}

async function AdminDashboardContent() {
  await connection();
  const { supabase, profile } = await requireAdmin();

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone, currency, default_capacity_mode, default_mixed_capacity")
    .eq("id", 1)
    .single();

  const timeZone = settings?.timezone ?? "America/Argentina/Buenos_Aires";
  const currency = settings?.currency ?? "ARS";
  const todayIso = getTodayIsoInTimeZone(timeZone);
  const nowTimeShort = getNowTimeShortInTimeZone(timeZone);
  const weekIso = addDaysIso(todayIso, 7);
  const monthStartIso = `${todayIso.slice(0, 7)}-01`;
  const monthPrefix = todayIso.slice(0, 7);

  const [
    studentsRes,
    subjectsCountRes,
    upcomingSlotsRes,
    activeBookingsRes,
    taughtMonthRes,
    ledgerRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, first_name, last_name, can_book, role")
      .eq("is_active", true),
    supabase
      .from("subjects")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("schedule_slots")
      .select("id, slot_date, start_time, end_time")
      .gte("slot_date", todayIso)
      .lte("slot_date", weekIso)
      .eq("is_blocked", false),
    supabase
      .from("bookings")
      .select(
        `
        id,
        session_group_id,
        status,
        modality,
        confirmation_sent_at,
        slot:schedule_slots!bookings_slot_id_fkey (
          slot_date,
          start_time,
          end_time,
          is_blocked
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
      .in("status", ["booked", "confirmed"]),
    supabase
      .from("bookings")
      .select(
        `
        session_group_id,
        slot:schedule_slots!bookings_slot_id_fkey!inner (
          slot_date,
          start_time,
          end_time
        )
      `
      )
      .eq("status", "taught")
      .gte("slot.slot_date", monthStartIso),
    supabase
      .from("ledger_entries")
      .select("student_id, entry_type, amount, occurred_at"),
  ]);

  // 1. Alumnos activos y pendientes de alta
  const allActiveProfiles = studentsRes.data ?? [];
  const activeStudents = allActiveProfiles.filter((p) => p.role === "student");
  const pendingApprovalCount = activeStudents.filter((p) => !p.can_book).length;
  const approvedStudentsCount = activeStudents.length - pendingApprovalCount;

  const profileNameMap = new Map<string, string>();
  for (const p of allActiveProfiles) {
    const full = `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim();
    profileNameMap.set(p.id, full || "Alumno");
  }

  // 2. Disponibilidad próx. 7 días (excluyendo franjas de hoy ya pasadas)
  const validUpcomingSlots = (upcomingSlotsRes.data ?? []).filter((slot) => {
    if (slot.slot_date > todayIso) return true;
    return formatTimeShort(slot.end_time) > nowTimeShort;
  });
  const upcomingSlotCount = validUpcomingSlots.length;
  const upcomingTotalMinutes = validUpcomingSlots.reduce(
    (acc, slot) =>
      acc + Math.max(0, timeToMinutes(slot.end_time) - timeToMinutes(slot.start_time)),
    0
  );

  // 3. Agrupar sesiones activas (booked / confirmed)
  const rawActiveBookings = (activeBookingsRes.data ??
    []) as unknown as ActiveBookingRow[];
  const sessionMap = new Map<
    string,
    {
      slotDate: string;
      startTimes: string[];
      endTimes: string[];
      totalMinutes: number;
      confirmed: boolean;
      confirmationSentAt: string | null;
      hasStudentEmail: boolean;
      modality: "presencial" | "virtual";
      studentName: string;
      subjects: Set<string>;
    }
  >();

  for (const bk of rawActiveBookings) {
    if (!bk.slot) continue;
    const key = bk.session_group_id || bk.id;
    const existing = sessionMap.get(key);
    const mins = Math.max(
      0,
      timeToMinutes(bk.slot.end_time) - timeToMinutes(bk.slot.start_time)
    );
    const studentFullName = bk.student
      ? `${bk.student.first_name ?? ""} ${bk.student.last_name ?? ""}`.trim() ||
        "Alumno"
      : "Alumno";

    if (!existing) {
      sessionMap.set(key, {
        slotDate: bk.slot.slot_date,
        startTimes: [bk.slot.start_time],
        endTimes: [bk.slot.end_time],
        totalMinutes: mins,
        confirmed: bk.status === "confirmed",
        confirmationSentAt: bk.confirmation_sent_at,
        hasStudentEmail: Boolean(bk.student?.email),
        modality: bk.modality === "virtual" ? "virtual" : "presencial",
        studentName: studentFullName,
        subjects: new Set(bk.subject?.name ? [bk.subject.name] : []),
      });
    } else {
      existing.startTimes.push(bk.slot.start_time);
      existing.endTimes.push(bk.slot.end_time);
      existing.totalMinutes += mins;
      if (bk.status === "confirmed") existing.confirmed = true;
      if (bk.confirmation_sent_at && !existing.confirmationSentAt) {
        existing.confirmationSentAt = bk.confirmation_sent_at;
      }
      if (bk.subject?.name) existing.subjects.add(bk.subject.name);
    }
  }

  const groupedSessions: GroupedSessionSummary[] = Array.from(
    sessionMap.entries()
  )
    .map(([sessionGroupId, item]) => {
      const startTime = item.startTimes.sort()[0] ?? "00:00:00";
      const endTime =
        item.endTimes.sort()[item.endTimes.length - 1] ?? "00:00:00";
      const isPast =
        item.slotDate < todayIso ||
        (item.slotDate === todayIso &&
          formatTimeShort(endTime) <= nowTimeShort);

      return {
        sessionGroupId,
        slotDate: item.slotDate,
        startTime,
        endTime,
        totalMinutes: item.totalMinutes,
        status: item.confirmed ? ("confirmed" as const) : ("booked" as const),
        confirmationSentAt: item.confirmationSentAt,
        hasStudentEmail: item.hasStudentEmail,
        modality: item.modality,
        studentName: item.studentName,
        subjectLabel:
          Array.from(item.subjects).join(" / ") || "Sin materia",
        isPast,
      };
    })
    .sort((a, b) => {
      if (a.slotDate !== b.slotDate) return a.slotDate.localeCompare(b.slotDate);
      return a.startTime.localeCompare(b.startTime);
    });

  const pastUnclosedSessions = groupedSessions.filter((s) => s.isPast);
  const upcomingSessions = groupedSessions.filter((s) => !s.isPast);
  const todaySessions = upcomingSessions.filter((s) => s.slotDate === todayIso);
  const todayConfirmedCount = todaySessions.filter(
    (s) => s.status === "confirmed"
  ).length;
  const weekSessionsCount = upcomingSessions.filter(
    (s) => s.slotDate <= weekIso
  ).length;
  const nextFiveSessions = upcomingSessions.slice(0, 5);

  // 4. Clases dictadas este mes
  const rawTaught = (taughtMonthRes.data ?? []) as unknown as TaughtBookingRow[];
  const taughtSessionIds = new Set<string>();
  let taughtMonthMinutes = 0;
  for (const row of rawTaught) {
    if (!row.slot) continue;
    if (!row.slot.slot_date.startsWith(monthPrefix)) continue;
    taughtSessionIds.add(row.session_group_id);
    taughtMonthMinutes += Math.max(
      0,
      timeToMinutes(row.slot.end_time) - timeToMinutes(row.slot.start_time)
    );
  }
  const taughtMonthSessionsCount = taughtSessionIds.size;

  // 5. Ingresos del mes y saldos pendientes a cobrar
  let monthlyIncome = 0;
  const balanceByStudent = new Map<string, number>();

  for (const entry of ledgerRes.data ?? []) {
    const amount = Number(entry.amount) || 0;
    const prev = balanceByStudent.get(entry.student_id) ?? 0;
    if (entry.entry_type === "charge") {
      balanceByStudent.set(entry.student_id, prev + amount);
    } else if (entry.entry_type === "payment") {
      balanceByStudent.set(entry.student_id, prev - amount);
      const localDate = getIsoDateInTimeZone(entry.occurred_at, timeZone);
      if (localDate.startsWith(monthPrefix)) {
        monthlyIncome += amount;
      }
    }
  }

  let totalPendingDebt = 0;
  const debtors: Array<{ studentId: string; name: string; balance: number }> =
    [];

  for (const [studentId, balance] of balanceByStudent.entries()) {
    if (balance > 0) {
      totalPendingDebt += balance;
      debtors.push({
        studentId,
        name: profileNameMap.get(studentId) ?? "Alumno",
        balance,
      });
    }
  }
  debtors.sort((a, b) => b.balance - a.balance);
  const topDebtors = debtors.slice(0, 3);

  const hasAlerts =
    pendingApprovalCount > 0 ||
    pastUnclosedSessions.length > 0 ||
    topDebtors.length > 0;

  const cards = [
    {
      href: "/admin/horarios",
      icon: LuCalendarDays,
      title: "Agenda y plantilla semanal",
      desc: "Turnos mañana/tarde, cupos, bloqueos, recordatorios y excepciones.",
    },
    {
      href: "/admin/cuenta-corriente",
      icon: LuWallet,
      title: "Cuenta corriente",
      desc: "Ganancias por período, saldos por alumno y registro de pagos.",
    },
    {
      href: "/admin/precios",
      icon: LuTag,
      title: "Precios y promociones",
      desc: "Cartelera pública de tarifas, packs y tarifa base por hora.",
    },
    {
      href: "/admin/alumnos",
      icon: LuUsers,
      title: "Padrón de alumnos",
      desc: "Altas docentes, notas privadas, datos reales y alumnos manuales.",
    },
    {
      href: "/admin/materias",
      icon: LuBookOpen,
      title: "Catálogo de materias",
      desc: "Agregá, renombrá o activá/desactivá materias disponibles.",
    },
    {
      href: "/admin/reportes",
      icon: LuFileSpreadsheet,
      title: "Reportes Excel (.xlsx)",
      desc: "Planilla integral con fórmulas y reportes de clases o pagos.",
    },
    {
      href: "/admin/configuracion",
      icon: LuSettings,
      title: "Configuración y notificaciones",
      desc: "Correos a alumnos, avisos y recordatorios al docente y cupo global.",
    },
  ];

  return (
    <>
      <AppNavbar role="admin" profileCompleted activePath="/admin" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Panel docente
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Hola, {profile.first_name} {profile.last_name}. Modalidad global:{" "}
              <span className="font-medium text-slate-900">
                {settings?.default_capacity_mode === "mixed"
                  ? `Mixta (hasta ${settings.default_mixed_capacity} alumnos)`
                  : "Estricta (1 alumno o mismo grupo/materia/tema)"}
              </span>
              .
            </p>
          </div>
          <p className="text-xs font-medium capitalize text-slate-500">
            {formatIsoDateLong(todayIso)} · {subjectsCountRes.count ?? 0}{" "}
            materias activas
          </p>
        </div>

        {/* 6 KPIs clave */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <Link
            href="/admin/horarios"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Clases de hoy
              </p>
              <LuCalendarDays className="h-4 w-4 text-emerald-600 dark:text-[#6EE7B7]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {todaySessions.length}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {todaySessions.length === 0
                ? "Sin sesiones pendientes hoy"
                : `${todayConfirmedCount} confirmada(s) · ${todaySessions.length - todayConfirmedCount} sin confirmar`}
            </p>
          </Link>

          <Link
            href="/admin/horarios"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Disponibilidad (próx. 7 días)
              </p>
              <LuClock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {formatHoursCompact(upcomingTotalMinutes)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {upcomingSlotCount} franjas de 30 min · {weekSessionsCount}{" "}
              sesión(es) activa(s)
            </p>
          </Link>

          <Link
            href="/admin/horarios"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Dictadas este mes
              </p>
              <LuCircleCheck className="h-4 w-4 text-emerald-600 dark:text-[#6EE7B7]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {taughtMonthSessionsCount}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {formatHoursCompact(taughtMonthMinutes)} dictadas en el mes
            </p>
          </Link>

          <Link
            href="/admin/cuenta-corriente"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Ingresos del mes
              </p>
              <LuTrendingUp className="h-4 w-4 text-emerald-600 dark:text-[#6EE7B7]" />
            </div>
            <p className="mt-2 font-mono text-xl font-semibold text-emerald-700 sm:text-2xl dark:text-[#6EE7B7]">
              {formatCurrency(monthlyIncome, currency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Pagos registrados este mes
            </p>
          </Link>

          <Link
            href="/admin/cuenta-corriente"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Saldo pendiente a cobrar
              </p>
              <LuWallet className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-2 font-mono text-xl font-semibold text-slate-900 sm:text-2xl">
              {formatCurrency(totalPendingDebt, currency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {debtors.length === 0
                ? "Todos los alumnos al día"
                : `En ${debtors.length} alumno(s) con saldo deudor`}
            </p>
          </Link>

          <Link
            href="/admin/alumnos"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Alumnos activos
              </p>
              <LuUsers className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {activeStudents.length}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {approvedStudentsCount} habilitado(s)
              {pendingApprovalCount > 0
                ? ` · ${pendingApprovalCount} pendiente(s)`
                : ""}
            </p>
          </Link>
        </section>

        {/* Pendientes de atención + Próximas clases */}
        <section className="mt-6 grid gap-4 lg:grid-cols-12">
          {/* Próximas clases */}
          <div
            className={`rounded-2xl border border-slate-200 bg-white p-5 ${
              hasAlerts ? "lg:col-span-7" : "lg:col-span-12"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Próximas clases
                </h2>
                <p className="text-xs text-slate-500">
                  Tus siguientes sesiones activas ordenadas por horario.
                </p>
              </div>
              <Link
                href="/admin/horarios"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-[#6EE7B7]"
              >
                Ver agenda completa
                <LuArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {nextFiveSessions.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                No hay próximas clases reservadas por el momento.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {nextFiveSessions.map((session) => (
                  <li
                    key={session.sessionGroupId}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {session.studentName}{" "}
                        <span className="font-normal text-slate-500">
                          · {session.subjectLabel}
                        </span>
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span className="capitalize">
                          {session.slotDate === todayIso
                            ? "Hoy"
                            : formatIsoDateLong(session.slotDate)}
                        </span>
                        <span>·</span>
                        <span className="font-mono font-medium text-slate-700">
                          {formatTimeShort(session.startTime)}–
                          {formatTimeShort(session.endTime)}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                          {formatDurationMinutes(session.totalMinutes)}
                        </span>
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                          {session.modality === "virtual"
                            ? "Virtual"
                            : "Presencial"}
                        </span>
                      </div>
                    </div>
                    <UpcomingSessionNotifyButton
                      sessionGroupId={session.sessionGroupId}
                      status={session.status}
                      confirmationSentAt={session.confirmationSentAt}
                      hasEmail={session.hasStudentEmail}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Pendientes de atención */}
          {hasAlerts ? (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div className="flex items-center gap-2">
                <LuTriangleAlert className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
                <h2 className="text-base font-semibold text-slate-900">
                  Pendientes de atención
                </h2>
              </div>

              {pendingApprovalCount > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-xs text-amber-900">
                  <p>
                    <strong>{pendingApprovalCount} alumno(s)</strong> esperando
                    tu alta docente para reservar turnos online.
                  </p>
                  <Link
                    href="/admin/alumnos"
                    className="font-semibold underline hover:opacity-80"
                  >
                    Revisar en Alumnos →
                  </Link>
                </div>
              ) : null}

              {pastUnclosedSessions.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-3 text-xs text-red-900">
                  <p>
                    <strong>{pastUnclosedSessions.length} clase(s)</strong> ya
                    pasaron y todavía no fueron marcadas como{" "}
                    <em>Dictada</em> ni <em>No dictada</em>.
                  </p>
                  <Link
                    href="/admin/horarios"
                    className="font-semibold underline hover:opacity-80"
                  >
                    Cerrar en Agenda →
                  </Link>
                </div>
              ) : null}

              {topDebtors.length > 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">
                      Mayores saldos pendientes
                    </p>
                    <Link
                      href="/admin/cuenta-corriente"
                      className="text-[11px] font-semibold text-emerald-700 hover:underline dark:text-[#6EE7B7]"
                    >
                      Ver todos →
                    </Link>
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {topDebtors.map((d) => (
                      <li
                        key={d.studentId}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-slate-700">
                          {d.name}
                        </span>
                        <span className="shrink-0 font-mono font-semibold text-amber-800 dark:text-amber-300">
                          {formatCurrency(d.balance, currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* Accesos rápidos */}
        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-500/50"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {card.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">{card.desc}</p>
                </div>
              </Link>
            );
          })}
        </section>
      </main>
    </>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="dashboard"
          title="Cargando resumen docente..."
          subtitle="Actualizando métricas y próximas clases"
        />
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
