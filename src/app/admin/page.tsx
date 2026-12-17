import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  LuBookOpen,
  LuCalendarDays,
  LuFileSpreadsheet,
  LuTag,
  LuUsers,
  LuWallet,
} from "react-icons/lu";
import { requireAdmin } from "@/lib/auth/session";
import { addDaysIso, getTodayIsoInTimeZone } from "@/lib/date-utils";
import { AppNavbar } from "@/components/app-navbar";

async function AdminDashboardContent() {
  await connection();
  const { supabase, profile } = await requireAdmin();

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone, default_capacity_mode, default_mixed_capacity")
    .eq("id", 1)
    .single();

  const todayIso = getTodayIsoInTimeZone(
    settings?.timezone ?? "America/Argentina/Buenos_Aires"
  );
  const weekIso = addDaysIso(todayIso, 7);

  const [
    studentsCount,
    pendingApprovalCount,
    subjectsCount,
    upcomingSlotsCount,
    activeBookingsRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student")
      .eq("is_active", true),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student")
      .eq("is_active", true)
      .eq("can_book", false),
    supabase
      .from("subjects")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("schedule_slots")
      .select("id", { count: "exact", head: true })
      .gte("slot_date", todayIso)
      .lte("slot_date", weekIso)
      .eq("is_blocked", false),
    supabase
      .from("bookings")
      .select("session_group_id")
      .in("status", ["booked", "confirmed"]),
  ]);

  const activeSessionsCount = new Set(
    (activeBookingsRes.data ?? []).map((b) => b.session_group_id)
  ).size;

  const cards = [
    {
      href: "/admin/horarios",
      icon: LuCalendarDays,
      title: "Agenda y plantilla semanal",
      desc: "Configurá turnos mañana/tarde, generá franjas, ajustá cupos, bloqueá horarios o agregá alumnos por excepción.",
    },
    {
      href: "/admin/cuenta-corriente",
      icon: LuWallet,
      title: "Cuenta corriente (Libro Mayor)",
      desc: "Controlá ganancias por período, consultá saldos por alumno, registrá pagos flexibles y revisá movimientos.",
    },
    {
      href: "/admin/precios",
      icon: LuTag,
      title: "Precios y promociones",
      desc: "Administrá la cartelera pública de tarifas, packs y la tarifa base sugerida por hora.",
    },
    {
      href: "/admin/alumnos",
      icon: LuUsers,
      title: "Padrón de alumnos",
      desc: "Editá datos reales de alumnos registrados con Google o cargá alumnos manuales de imprevisto.",
    },
    {
      href: "/admin/materias",
      icon: LuBookOpen,
      title: "Catálogo de materias",
      desc: "Agregá, renombrá o activá/desactivá las materias disponibles para reservas.",
    },
    {
      href: "/admin/reportes",
      icon: LuFileSpreadsheet,
      title: "Reportes Excel (.xlsx)",
      desc: "Descargá tus reportes independientes de horarios/clases y de pagos y cuenta corriente.",
    },
  ];

  return (
    <>
      <AppNavbar role="admin" profileCompleted activePath="/admin" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Panel docente
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hola, {profile.first_name} {profile.last_name}. Modalidad global
            actual:{" "}
            <span className="font-medium text-slate-900">
              {settings?.default_capacity_mode === "mixed"
                ? `Mixta (hasta ${settings.default_mixed_capacity} alumnos)`
                : "Estricta (1 alumno o mismo grupo/materia/tema)"}
            </span>
            .
          </p>
        </div>

        {(pendingApprovalCount.count ?? 0) > 0 ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-3.5 text-sm text-amber-900">
            <p>
              Tenés{" "}
              <strong>{pendingApprovalCount.count} alumno(s)</strong>{" "}
              pendiente(s) de alta docente para poder reservar turnos online.
            </p>
            <Link
              href="/admin/alumnos"
              className="rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
            >
              Revisar en Alumnos
            </Link>
          </div>
        ) : null}

        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Turnos habilitados (7 días)
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {upcomingSlotsCount.count ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Clases activas (sesiones)
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {activeSessionsCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Alumnos registrados
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {studentsCount.count ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Materias activas
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {subjectsCount.count ?? 0}
            </p>
          </div>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-500/50 sm:p-6"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">{card.desc}</p>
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
        <div className="mx-auto w-full max-w-6xl px-4 py-10">
          <div className="h-10 w-56 rounded-lg bg-slate-100" />
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="h-24 rounded-2xl bg-slate-100" />
            <div className="h-24 rounded-2xl bg-slate-100" />
            <div className="h-24 rounded-2xl bg-slate-100" />
            <div className="h-24 rounded-2xl bg-slate-100" />
          </div>
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
