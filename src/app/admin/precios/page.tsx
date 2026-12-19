import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { PricingManager } from "./pricing-manager";

async function AdminPricingContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const [settingsRes, itemsRes] = await Promise.all([
    supabase
      .from("app_settings")
      .select("currency, teacher_display_name, teacher_whatsapp")
      .eq("id", 1)
      .single(),
    supabase
      .from("pricing_items")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  return (
    <>
      <AppNavbar role="admin" profileCompleted activePath="/admin/precios" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Administración de precios y promociones
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Definí las tarifas visibles en la cartelera pública y cuál es la
            tarifa base por hora sugerida al marcar clases dictadas.
          </p>
        </div>

        <PricingManager
          items={itemsRes.data ?? []}
          currency={settingsRes.data?.currency ?? "ARS"}
          teacherDisplayName={
            settingsRes.data?.teacher_display_name ?? "Franco Tula"
          }
          teacherWhatsapp={settingsRes.data?.teacher_whatsapp ?? ""}
        />
      </main>
    </>
  );
}

export default function AdminPricingPage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="pricing"
          title="Cargando tarifas y promociones..."
          subtitle="Obteniendo precios vigentes"
        />
      }
    >
      <AdminPricingContent />
    </Suspense>
  );
}
