import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  LuGraduationCap,
  LuLogIn,
  LuLogOut,
  LuMessageCircle,
  LuWrench,
} from "react-icons/lu";
import { createClient } from "@/lib/supabase/server";
import { buildWhatsAppHref, formatArPhone } from "@/lib/format-utils";
import { signOut } from "@/app/auth/actions";

async function MaintenanceContent() {
  await connection();
  const supabase = await createClient();

  const [{ data: settings }, { data: authData }] = await Promise.all([
    supabase
      .from("app_settings")
      .select("maintenance_message, teacher_display_name, teacher_whatsapp")
      .eq("id", 1)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);

  const user = authData?.user ?? null;
  const message =
    settings?.maintenance_message?.trim() ||
    "Estamos realizando mejoras y pruebas en AulaSync. Volvemos en breve.";
  const teacherName = settings?.teacher_display_name?.trim() || "el docente";
  const teacherWhatsapp = settings?.teacher_whatsapp?.trim() || "";
  const whatsappHref = buildWhatsAppHref(
    teacherWhatsapp,
    "Hola! Vi que AulaSync está en mantenimiento y quería hacerte una consulta."
  );
  const formattedPhone = formatArPhone(teacherWhatsapp);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mx-auto flex items-center justify-center gap-2 text-lg font-bold tracking-tight text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-[#6EE7B7] dark:text-[#052E22]">
            <LuGraduationCap className="h-5 w-5" />
          </span>
          <span>
            AulaSync
            <span className="text-emerald-600 dark:text-[#6EE7B7]">.</span>
          </span>
        </div>

        <div className="mx-auto mt-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/60 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:text-amber-300">
          <LuWrench className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
          Plataforma en mantenimiento
        </h1>

        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
          {message}
        </p>

        {whatsappHref ? (
          <div className="mt-6">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#052E22] dark:hover:bg-emerald-400"
            >
              <LuMessageCircle className="h-4 w-4" />
              <span>Escribir a {teacherName} por WhatsApp</span>
            </a>
            {formattedPhone ? (
              <p className="mt-1.5 font-mono text-xs text-slate-500 tabular-nums">
                {formattedPhone}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-8 border-t border-slate-100 pt-5">
          {user ? (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-500">
                Sesión iniciada como{" "}
                <strong className="text-slate-700">{user.email}</strong> (sin
                acceso de prueba habilitado).
              </p>
              <form action={signOut}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LuLogOut className="h-3.5 w-3.5" />
                  <span>Cerrar sesión para cambiar de cuenta</span>
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              <LuLogIn className="h-3.5 w-3.5" />
              <span>¿Sos docente o cuenta de prueba? Iniciar sesión</span>
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}

export default function MaintenancePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-slate-500">
          Cargando estado de la plataforma...
        </main>
      }
    >
      <MaintenanceContent />
    </Suspense>
  );
}
