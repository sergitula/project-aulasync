import { Suspense } from "react";
import Link from "next/link";
import {
  LuCalendarCheck,
  LuGraduationCap,
  LuMail,
  LuShieldCheck,
  LuWallet,
} from "react-icons/lu";
import { GoogleSignInButton } from "./google-sign-in-button";

const ERROR_MESSAGES: Record<string, string> = {
  oauth_cancelled:
    "Cancelaste el inicio de sesión con Google. Podés volver a intentarlo cuando quieras.",
  missing_code:
    "No se recibió el código de verificación de Google. Intentá ingresar nuevamente.",
  auth_callback_failed:
    "No pudimos validar tu sesión con Google. Verificá la configuración e intentá otra vez.",
  session_unavailable:
    "Tu sesión no quedó activa. Por favor, iniciá sesión nuevamente.",
};

async function LoginErrorBanner({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const errorText = params.error
    ? ERROR_MESSAGES[params.error] ??
      "Ocurrió un inconveniente al iniciar sesión. Intentá nuevamente."
    : null;

  if (!errorText) return null;

  return (
    <div
      role="alert"
      className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      {errorText}
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="grid flex-1 lg:grid-cols-2">
      {/* Columna izquierda: identidad y beneficios (oculta detalles pesados en 375px) */}
      <section className="flex flex-col justify-between bg-[#F1F5F9] px-6 py-10 sm:px-12 lg:px-16 lg:py-14 dark:bg-[#06090E]">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-[#6EE7B7] dark:text-[#052E22]">
            <LuGraduationCap className="h-5 w-5" />
          </span>
          <span>
            AulaSync
            <span className="text-emerald-600 dark:text-[#6EE7B7]">.</span>
          </span>
        </Link>

        <div className="my-10 max-w-md space-y-6 lg:my-0">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-[#6EE7B7]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#6EE7B7]" />
            Clases particulares personalizadas
          </span>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Organizá tus clases{" "}
            <span className="text-emerald-600 dark:text-[#6EE7B7]">
              en un solo lugar.
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            Reservá horarios a tu medida, recibí recordatorios automáticos por
            correo y seguí tu cuenta corriente con total transparencia.
          </p>

          <ul className="hidden space-y-3.5 pt-2 sm:block">
            <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
                <LuCalendarCheck className="h-4 w-4" />
              </span>
              Disponibilidad horaria actualizada al instante
            </li>
            <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
                <LuMail className="h-4 w-4" />
              </span>
              Confirmación de asistencia en 1 clic por correo
            </li>
            <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-[#6EE7B7]">
                <LuWallet className="h-4 w-4" />
              </span>
              Cuenta corriente clara: solo se cobran clases dictadas
            </li>
          </ul>
        </div>

        <p className="hidden text-xs text-slate-500 lg:block dark:text-slate-500">
          Matemática · Física · Química · Programación
        </p>
      </section>

      {/* Columna derecha: acceso Google */}
      <section className="flex items-center justify-center bg-white px-4 py-10 sm:px-10 dark:bg-[#0D1219]">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-[#6EE7B7]">
              Bienvenido a AulaSync
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Ingresá a tu cuenta
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Usá tu cuenta de Google para reservar turnos y gestionar tus
              clases.
            </p>
          </div>

          <Suspense fallback={null}>
            <LoginErrorBanner searchParams={searchParams} />
          </Suspense>

          <GoogleSignInButton />

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-[#222C3A] dark:bg-[#141B25] dark:text-slate-400">
            <div className="mb-1.5 flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-200">
              <LuShieldCheck className="h-4 w-4 text-emerald-600 dark:text-[#6EE7B7]" />
              <span>Notificaciones por correo electrónico</span>
            </div>
            Extraemos automáticamente tu correo de Google para enviarte
            recordatorios de asistencia y avisos de horarios. Si es tu primer
            ingreso, te pediremos tus datos reales en un paso rápido.
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 border-t border-slate-100 pt-5 text-sm dark:border-[#1E2736]">
            <Link
              href="/horarios"
              className="font-medium text-emerald-700 hover:underline dark:text-[#6EE7B7]"
            >
              Ver horarios como invitado
            </Link>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <Link
              href="/precios"
              className="font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Ver precios
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
