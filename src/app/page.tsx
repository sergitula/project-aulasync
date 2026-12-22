import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  LuCalendarDays,
  LuMailCheck,
  LuMessageCircle,
  LuCalendarOff,
  LuTag,
  LuWallet,
} from "react-icons/lu";
import { getCurrentSessionProfile } from "@/lib/auth/session";
import { formatIsoDateLong } from "@/lib/date-utils";
import { buildWhatsAppHref } from "@/lib/format-utils";
import { AppNavbar } from "@/components/app-navbar";

async function HomeSessionView() {
  await connection();
  const { supabase, user, profile } = await getCurrentSessionProfile();

  const { data: settings } = await supabase
    .from("app_settings")
    .select(
      "recess_enabled, recess_return_date, recess_message, teacher_display_name, teacher_whatsapp"
    )
    .eq("id", 1)
    .maybeSingle();

  const recessEnabled = Boolean(settings?.recess_enabled);
  const recessReturnDate = settings?.recess_return_date ?? null;
  const recessMessage =
    settings?.recess_message?.trim() ||
    "Estamos en período de receso. Podés consultar tu cuenta corriente y las tarifas vigentes; retomamos las clases normalmente al regresar.";
  const teacherName = settings?.teacher_display_name?.trim() || "el docente";
  const whatsappHref = buildWhatsAppHref(
    settings?.teacher_whatsapp,
    "Hola! Vi el aviso de receso en AulaSync y quería hacerte una consulta."
  );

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
        <div
          className={
            recessEnabled
              ? "grid gap-8 lg:grid-cols-12 lg:items-center"
              : "max-w-2xl"
          }
        >
          <div
            className={`space-y-5 ${recessEnabled ? "lg:col-span-7" : ""}`}
          >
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
              duración que necesites y seguí tus clases dictadas y pagos con
              total claridad.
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

          {recessEnabled ? (
            <aside className="rounded-2xl border border-amber-300/60 bg-amber-50/50 p-6 shadow-xs lg:col-span-5 dark:border-amber-400/35 dark:bg-amber-950/20">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300">
                  <LuCalendarOff className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                    Aviso importante
                  </p>
                  <h2 className="text-base font-semibold text-slate-900">
                    Período de receso
                  </h2>
                </div>
              </div>

              {recessReturnDate ? (
                <p className="mt-4 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700">
                  Regreso estimado:{" "}
                  <strong className="capitalize text-slate-900">
                    {formatIsoDateLong(recessReturnDate)}
                  </strong>
                </p>
              ) : null}

              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {recessMessage}
              </p>

              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-500/20 dark:text-[#6EE7B7]"
                >
                  <LuMessageCircle className="h-4 w-4" />
                  <span>Consultar a {teacherName} por WhatsApp</span>
                </a>
              ) : null}
            </aside>
          ) : null}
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
