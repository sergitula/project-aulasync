import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getTodayIsoInTimeZone } from "@/lib/date-utils";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { ReportsClient } from "./reports-client";

async function AdminReportsContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone")
    .eq("id", 1)
    .single();

  const todayIso = getTodayIsoInTimeZone(
    settings?.timezone ?? "America/Argentina/Buenos_Aires"
  );

  return (
    <>
      <AppNavbar role="admin" profileCompleted activePath="/admin/reportes" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Reportes y exportación a Excel
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Descargá tus planillas en formato Excel listas para abrir en
            Microsoft Excel o Google Sheets.
          </p>
        </div>

        <ReportsClient todayIso={todayIso} />
      </main>
    </>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="reports"
          title="Cargando reportes Excel..."
          subtitle="Preparando módulo de exportación"
        />
      }
    >
      <AdminReportsContent />
    </Suspense>
  );
}
