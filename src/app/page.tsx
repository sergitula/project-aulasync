import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  LuCalendarDays,
  LuMailCheck,
  LuTag,
  LuWallet,
} from "react-icons/lu";
import { getCurrentSessionProfile } from "@/lib/auth/session";
import { AppNavbar } from "@/components/app-navbar";

async function HomeSessionView() {
  await connection();
  const { user, profile } = await getCurrentSessionProfile();

  const displayName =
    profile?.first_name || profile?.last_name
      ? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()
      : user?.email ?? null;

  const role = !user ? "guest" : profile?.role === "admin" ? "admin" : "student";

  return (
    <>
      <AppNavbar
        role={role}
        profileCompleted={Boolean(profile?.profile_completed)}
        activePath="/"
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-2xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-[#6EE7B7]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#6EE7B7]" />
            Plataforma de clases particulares
          </span>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {displayName
              ? `Hola, ${displayName}`
              : "Turnos, clases particulares y cuenta corriente en un solo lugar"}
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            Consultá la disponibilidad horaria en tiempo real, reservá la
            duración que necesites y seguí tus clases dictadas y pagos con total
            claridad.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/horarios"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#172554]"
            >
              <LuCalendarDays className="h-4 w-4" />
              <span>Ver horarios disponibles</span>
            </Link>

            <Link
              href="/precios"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
            >
              <LuTag className="h-4 w-4" />
              <span>Materias y precios</span>
            </Link>

            {!user ? (
              <Link
                href="/login"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
              >
                Ingresar con Google
              </Link>
            ) : !profile?.profile_completed ? (
              <Link
                href="/onboarding"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
              >
                Completar datos personales
              </Link>
            ) : profile.role === "admin" ? (
              <Link
                href="/admin"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
              >
                Ir al panel docente
              </Link>
            ) : (
              <Link
                href="/mis-clases"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
              >
                Ver mis clases
              </Link>
            )}
          </div>
        </div>

        <section className="mt-12 grid gap-5 border-t border-slate-200 pt-10 sm:grid-cols-3">
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
              <LuCalendarDays className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900">
              Disponibilidad en tiempo real
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              Grilla pública en lista o tabla semanal sin exponer datos
              personales de otros alumnos.
            </p>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
              <LuMailCheck className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900">
              Confirmación por correo
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              Recordatorios automáticos con botones directos para confirmar o
              liberar el lugar al instante.
            </p>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
              <LuWallet className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900">
              Cuenta corriente transparente
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              Solo se registran cargos por clases dictadas, con abonos flexibles
              y saldo actualizado.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
            <div className="h-10 w-64 rounded-lg bg-slate-100" />
            <div className="mt-6 h-24 max-w-2xl rounded-xl bg-slate-100" />
          </div>
        }
      >
        <HomeSessionView />
      </Suspense>
    </div>
  );
}
