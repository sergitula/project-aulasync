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
  formatIsoDateLong,
  formatTimeShort,
  getNowTimeShortInTimeZone,
  getTodayIsoInTimeZone,
  timeToMinutes,
} from "@/lib/date-utils";
import { formatCurrency } from "@/lib/format-currency";
import { pluralize } from "@/lib/format-utils";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { UpcomingSessionsPanel } from "./upcoming-sessions-panel";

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
  const upcomingPanelSessions = upcomingSessions.slice(0, 15);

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

  const primaryCards = [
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
      desc: "Agregá, renombrá o activá y desactivá materias disponibles.",
    },
    {
      href: "/admin/reportes",
      icon: LuFileSpreadsheet,
      title: "Reportes Excel",
      desc: "Planilla integral con fórmulas y reportes de clases o pagos.",
    },
  ];

  const isMixedMode = settings?.default_capacity_mode === "mixed";
  const modeTooltip = isMixedMode
    ? `Modalidad Mixta: hasta ${settings?.default_mixed_capacity ?? 2} alumnos simultáneos de distintas materias por turno.`
    : "Modalidad Estricta: 1 alumno por turno o alumnos del mismo grupo, materia y tema.";
  const activeSubjectsCount = subjectsCountRes.count ?? 0;

  return (
    <>
      <AppNavbar role="admin" profileCompleted activePath="/admin" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Panel docente
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span>
                Hola, {profile.first_name} {profile.last_name}.
              </span>
              <span
                title={modeTooltip}
                className="inline-flex cursor-help items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#6EE7B7]" />
                {isMixedMode
                  ? `Modalidad: Mixta · máx. ${settings?.default_mixed_capacity ?? 2}`
                  : "Modalidad: Estricta"}
              </span>
            </div>
          </div>
          <p className="text-xs font-medium text-slate-500">
            <span className="capitalize">{formatIsoDateLong(todayIso)}</span> ·{" "}
            {pluralize(activeSubjectsCount, "materia activa", "materias activas")}
          </p>
        </div>

        {/* 6 KPIs clave */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
          <Link
            href="/admin/horarios"
            className="rounded-2xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Clases de hoy
              </p>
              <LuCalendarDays className="h-4 w-4 shrink-0 text-emerald-600 dark:text-[#6EE7B7]" />
            </div>
            <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
              {todaySessions.length}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {todaySessions.length === 0
                ? "Sin sesiones pendientes hoy"
                : `${pluralize(todayConfirmedCount, "confirmada", "confirmadas")} · ${todaySessions.length - todayConfirmedCount} sin confirmar`}
            </p>
          </Link>

          <Link
            href="/admin/horarios"
            className="rounded-2xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Disponibilidad · próx. 7 días
              </p>
              <LuClock className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
            </div>
            <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
              {formatHoursCompact(upcomingTotalMinutes)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {pluralize(upcomingSlotCount, "franja", "franjas")} de 30 min ·{" "}
              {pluralize(
                weekSessionsCount,
                "sesión activa",
                "sesiones activas"
              )}
            </p>
          </Link>

          <Link
            href="/admin/horarios"
            className="rounded-2xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Dictadas este mes
              </p>
              <LuCircleCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-[#6EE7B7]" />
            </div>
            <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
              {taughtMonthSessionsCount}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {formatHoursCompact(taughtMonthMinutes)} dictadas en el mes
            </p>
          </Link>

          <Link
            href="/admin/cuenta-corriente"
            className="rounded-2xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Ingresos del mes
              </p>
              <LuTrendingUp className="h-4 w-4 shrink-0 text-emerald-600 dark:text-[#6EE7B7]" />
            </div>
            <p className="mt-1.5 truncate font-mono text-lg font-semibold tabular-nums text-emerald-700 sm:mt-2 sm:text-2xl dark:text-[#6EE7B7]">
              {formatCurrency(monthlyIncome, currency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Pagos registrados este mes
            </p>
          </Link>

          <Link
            href="/admin/cuenta-corriente"
            className="rounded-2xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Saldo pendiente a cobrar
              </p>
              <LuWallet className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-1.5 truncate font-mono text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
              {formatCurrency(totalPendingDebt, currency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {debtors.length === 0
                ? "Todos los alumnos al día"
                : `En ${pluralize(debtors.length, "alumno", "alumnos")} con saldo deudor`}
            </p>
          </Link>

          <Link
            href="/admin/alumnos"
            className="rounded-2xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-emerald-500/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Alumnos activos
              </p>
              <LuUsers className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
            </div>
            <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
              {activeStudents.length}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {pluralize(approvedStudentsCount, "habilitado", "habilitados")}
              {pendingApprovalCount > 0
                ? ` · ${pluralize(pendingApprovalCount, "pendiente", "pendientes")}`
                : ""}
            </p>
          </Link>
        </section>

        {/* Pendientes de atención + Próximas clases */}
        <section className="mt-6 grid gap-4 lg:grid-cols-12">
          <UpcomingSessionsPanel
            sessions={upcomingPanelSessions}
            todayIso={todayIso}
            nowTimeShort={nowTimeShort}
            hasAlerts={hasAlerts}
          />

          {/* Pendientes de atención */}
          {hasAlerts ? (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div className="flex items-center gap-2">
                <LuTriangleAlert className="h-4.5 w-4.5 text-red-600 dark:text-red-400" />
                <h2 className="text-base font-semibold text-slate-900">
                  Pendientes de atención
                </h2>
              </div>

              {pendingApprovalCount > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-l-4 border-amber-200/70 border-l-amber-500 bg-amber-50/35 px-3.5 py-3 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/15 dark:text-amber-200">
                  <p>
                    <strong>
                      {pluralize(pendingApprovalCount, "alumno", "alumnos")}
                    </strong>{" "}
                    esperando tu alta docente para reservar turnos online.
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
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-l-4 border-red-200/70 border-l-red-500 bg-red-50/40 px-3.5 py-3 text-xs text-red-900 dark:border-red-500/35 dark:bg-red-950/20 dark:text-red-200">
                  <p>
                    <strong>
                      {pluralize(
                        pastUnclosedSessions.length,
                        "clase",
                        "clases"
                      )}
                    </strong>{" "}
                    ya pasaron y todavía no fueron marcadas como{" "}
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
                        <span className="shrink-0 font-mono font-semibold tabular-nums text-amber-800 dark:text-amber-300">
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

        {/* Accesos rápidos: grilla balanceada 3×2 + barra inferior de Configuración */}
        <section className="mt-6 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {primaryCards.map((card) => {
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
          </div>

          <Link
            href="/admin/configuracion"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition-colors hover:border-emerald-500/50"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
                <LuSettings className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-900">
                  Configuración y notificaciones
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Correos a alumnos, avisos y recordatorios al docente, modalidad
                  global e historial de envíos.
                </p>
              </div>
            </div>
            <LuArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-700 dark:group-hover:text-[#6EE7B7]" />
          </Link>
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
