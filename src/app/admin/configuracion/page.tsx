import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getActiveEmailProviderName } from "@/lib/email/mailer";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { ConfigAdminClient } from "./config-client";

async function AdminConfigContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const [settingsRes, logsRes] = await Promise.all([
    supabase.from("app_settings").select("*").eq("id", 1).single(),
    supabase
      .from("notification_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const effectiveSettings = settingsRes.data ?? {
    id: 1,
    default_capacity_mode: "strict" as const,
    default_mixed_capacity: 2,
    confirmation_lead_minutes: 120,
    notify_student_on_admin_add: false,
    notify_student_on_admin_remove: false,
    reminder_dispatch_mode: "automatic",
    earnings_reset_at: null,
    teacher_display_name: "Franco Tula",
    teacher_notification_email: null,
    teacher_notify_on_booking_changes: true,
    teacher_reminder_enabled: false,
    teacher_reminder_lead_minutes: 30,
    teacher_whatsapp: null,
    timezone: "America/Argentina/Buenos_Aires",
    currency: "ARS",
    updated_at: new Date().toISOString(),
  };

  const emailProvider = getActiveEmailProviderName();

  return (
    <>
      <AppNavbar
        role="admin"
        profileCompleted
        activePath="/admin/configuracion"
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Configuración y notificaciones
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Administrá las alertas por correo para alumnos, los avisos y
            recordatorios al docente, la automatización y la modalidad global de
            cupos.
          </p>
        </div>

        <ConfigAdminClient
          settings={effectiveSettings}
          notificationLogs={logsRes.data ?? []}
          emailProvider={emailProvider ?? "No configurado"}
        />
      </main>
    </>
  );
}

export default function AdminConfigPage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="settings"
          title="Cargando configuración y notificaciones..."
          subtitle="Obteniendo preferencias del docente y correos"
        />
      }
    >
      <AdminConfigContent />
    </Suspense>
  );
}
