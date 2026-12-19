import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getTodayIsoInTimeZone } from "@/lib/date-utils";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import {
  LedgerAdminClient,
  type LedgerEntryItem,
  type LedgerStudentItem,
} from "./ledger-admin-client";

async function AdminLedgerContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const [settingsRes, profilesRes, entriesRes] = await Promise.all([
    supabase
      .from("app_settings")
      .select("timezone, currency, earnings_reset_at")
      .eq("id", 1)
      .single(),
    supabase
      .from("profiles")
      .select("id, first_name, last_name, email, role")
      .order("last_name", { ascending: true, nullsFirst: false }),
    supabase
      .from("ledger_entries")
      .select("id, student_id, entry_type, amount, occurred_at, note")
      .order("occurred_at", { ascending: false })
      .limit(500),
  ]);

  const currency = settingsRes.data?.currency ?? "ARS";
  const earningsResetAt = settingsRes.data?.earnings_reset_at ?? null;
  const todayIso = getTodayIsoInTimeZone(
    settingsRes.data?.timezone ?? "America/Argentina/Buenos_Aires"
  );

  const entries = (entriesRes.data ?? []) as LedgerEntryItem[];
  const profileIdsWithEntries = new Set(entries.map((e) => e.student_id));

  // Mostrar todos los alumnos + cualquier perfil admin que tenga movimientos registrados
  const visibleProfiles = ((profilesRes.data ?? []) as LedgerStudentItem[]).filter(
    (p) => p.role === "student" || profileIdsWithEntries.has(p.id)
  );

  return (
    <>
      <AppNavbar
        role="admin"
        profileCompleted
        activePath="/admin/cuenta-corriente"
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Cuenta corriente (Libro Mayor)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Controlá tus ganancias por período, seguí los cargos por clases
            dictadas, cargá pagos flexibles y consultá los saldos actualizados.
          </p>
        </div>

        <LedgerAdminClient
          students={visibleProfiles}
          entries={entries}
          currency={currency}
          todayIso={todayIso}
          earningsResetAt={earningsResetAt}
        />
      </main>
    </>
  );
}

export default function AdminLedgerPage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="wallet"
          title="Cargando cuenta corriente..."
          subtitle="Calculando saldos y movimientos"
        />
      }
    >
      <AdminLedgerContent />
    </Suspense>
  );
}
