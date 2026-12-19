import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireCompletedProfile } from "@/lib/auth/session";
import { resolveEffectiveStudentContext } from "@/lib/auth/linked-students";
import { formatCurrency } from "@/lib/format-currency";
import { AppNavbar } from "@/components/app-navbar";
import { LinkedStudentBanner } from "@/components/linked-student-banner";
import { PageLoadingState } from "@/components/page-loading-state";

function formatDateTimeShort(isoTimestamp: string, timeZone: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(isoTimestamp));
}

async function StudentLedgerContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ hijo?: string }>;
}) {
  await connection();
  const [{ supabase, profile }, searchParams] = await Promise.all([
    requireCompletedProfile(),
    searchParamsPromise,
  ]);

  const studentCtx = await resolveEffectiveStudentContext(
    supabase,
    profile,
    searchParams?.hijo
  );

  const [settingsRes, entriesRes] = await Promise.all([
    supabase
      .from("app_settings")
      .select("currency, timezone")
      .eq("id", 1)
      .single(),
    supabase
      .from("ledger_entries")
      .select("id, entry_type, amount, occurred_at, note")
      .eq("student_id", studentCtx.targetStudent.id)
      .order("occurred_at", { ascending: false }),
  ]);

  const currency = settingsRes.data?.currency ?? "ARS";
  const timeZone =
    settingsRes.data?.timezone ?? "America/Argentina/Buenos_Aires";
  const entries = entriesRes.data ?? [];

  let totalCharges = 0;
  let totalPayments = 0;
  for (const e of entries) {
    if (e.entry_type === "charge") totalCharges += Number(e.amount);
    else totalPayments += Number(e.amount);
  }
  const balance = totalCharges - totalPayments;

  const balanceLabel =
    balance > 0
      ? "Saldo pendiente a pagar"
      : balance < 0
        ? "Saldo a favor (crédito disponible)"
        : "Cuenta al día";

  const balanceColor =
    balance > 0
      ? "text-amber-800 dark:text-amber-300"
      : balance < 0
        ? "text-emerald-700 dark:text-[#6EE7B7]"
        : "text-[#0F766E]";

  const balanceBg =
    balance > 0
      ? "border-amber-200/80 bg-amber-50/40"
      : balance < 0
        ? "border-emerald-200 bg-emerald-50/70"
        : "border-teal-200/80 bg-teal-50/40";

  return (
    <>
      <AppNavbar
        role={profile.role === "admin" ? "admin" : "student"}
        profileCompleted
        activePath="/mi-cuenta"
      />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        {studentCtx.isParentMode ? (
          <LinkedStudentBanner
            basePath="/mi-cuenta"
            linkedStudents={studentCtx.linkedStudents}
            activeStudentId={studentCtx.targetStudent.id}
            activeStudentName={studentCtx.targetStudent.name}
          />
        ) : null}

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Mi cuenta corriente
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Solo se registran cargos por clases efectivamente dictadas. Las
              reservas futuras no generan deuda.
            </p>
          </div>
          <Link
            href="/precios"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Ver tarifas vigentes
          </Link>
        </div>

        {/* Tarjeta única protagonista de saldo */}
        <section className={`rounded-2xl border p-6 sm:p-8 ${balanceBg}`}>
          <p className="text-sm font-medium text-slate-600">{balanceLabel}</p>
          <p
            className={`mt-2 font-mono text-3xl font-semibold sm:text-4xl ${balanceColor}`}
          >
            {formatCurrency(Math.abs(balance), currency)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {balance > 0
              ? "Podés abonar por transferencia o efectivo en tu próxima clase."
              : balance < 0
                ? "Tenés saldo a favor que se descontará automáticamente de tus próximas clases dictadas."
                : "No tenés saldos pendientes al día de hoy."}
          </p>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Historial de movimientos ({entries.length})
            </h2>
          </div>

          {entries.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-slate-500">
              Todavía no tenés movimientos en tu cuenta corriente.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {entries.map((entry) => {
                const isCharge = entry.entry_type === "charge";
                return (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-slate-500">
                          {formatDateTimeShort(entry.occurred_at, timeZone)}
                        </span>
                        <span
                          className={
                            isCharge
                              ? "rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                              : "rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-[#0F766E]"
                          }
                        >
                          {isCharge ? "Clase dictada" : "Pago realizado"}
                        </span>
                      </div>
                      {entry.note ? (
                        <p className="text-xs text-slate-600">{entry.note}</p>
                      ) : null}
                    </div>
                    <span
                      className={`font-mono text-sm font-semibold ${
                        isCharge ? "text-slate-900" : "text-[#0F766E]"
                      }`}
                    >
                      {isCharge ? "+" : "−"}
                      {formatCurrency(Number(entry.amount), currency)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

export default function StudentLedgerPage({
  searchParams,
}: {
  searchParams: Promise<{ hijo?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="wallet"
          title="Cargando tu cuenta corriente..."
          subtitle="Calculando saldo, clases y pagos"
        />
      }
    >
      <StudentLedgerContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
