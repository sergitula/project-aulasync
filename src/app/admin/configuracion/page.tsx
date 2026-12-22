import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getActiveEmailProviderName } from "@/lib/email/mailer";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { ConfigAdminClient } from "./config-client";

function formatRelativeMinutes(diffMinutes: number): string {
  if (diffMinutes < 1) return "hace menos de 1 min";
  if (diffMinutes === 1) return "hace 1 min";
  if (diffMinutes < 60) return `hace ${diffMinutes} min`;
  const hours = Math.floor(diffMinutes / 60);
  if (hours < 24) return hours === 1 ? "hace 1 hora" : `hace ${hours} horas`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "hace 1 día" : `hace ${days} días`;
}

function computeCronHealth(lastCronRunAt: string | null): {
  cronHealth: "active" | "delayed" | "never";
  lastCronRelative: string | null;
} {
  if (!lastCronRunAt) {
    return { cronHealth: "never", lastCronRelative: null };
  }
  const parsedMs = new Date(lastCronRunAt).getTime();
  if (!Number.isFinite(parsedMs)) {
    return { cronHealth: "never", lastCronRelative: null };
  }
  const diffMinutes = Math.max(0, Math.floor((Date.now() - parsedMs) / 60000));
  return {
    cronHealth: diffMinutes <= 25 ? "active" : "delayed",
    lastCronRelative: formatRelativeMinutes(diffMinutes),
  };
}

async function AdminConfigContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const [settingsRes, logsRes, allowlistRes, studentsRes] = await Promise.all([
    supabase.from("app_settings").select("*").eq("id", 1).single(),
    supabase
      .from("notification_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("site_maintenance_allowlist")
      .select("email, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, first_name, last_name, email")
      .eq("role", "student")
      .eq("is_active", true)
      .not("email", "is", null)
      .order("last_name", { ascending: true, nullsFirst: false }),
  ]);

  const effectiveSettings = settingsRes.data ?? {
    id: 1,
    last_cron_run_at: null,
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
    student_booking_enabled: true,
    recess_enabled: false,
    recess_return_date: null,
    recess_message: null,
    maintenance_enabled: false,
    maintenance_message: null,
    updated_at: new Date().toISOString(),
  };

  const maintenanceAllowedEmails = (allowlistRes.data ?? []).map(
    (row) => row.email
  );
  const studentEmailCandidates = (studentsRes.data ?? [])
    .filter((s): s is typeof s & { email: string } => Boolean(s.email))
    .map((s) => ({
      id: s.id,
      name: `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim() || s.email,
      email: s.email.toLowerCase(),
    }));

  const emailProvider = getActiveEmailProviderName();
  const { cronHealth, lastCronRelative } = computeCronHealth(
    effectiveSettings.last_cron_run_at
  );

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
          hasEmailProvider={Boolean(emailProvider)}
          cronHealth={cronHealth}
          lastCronRelative={lastCronRelative}
          maintenanceAllowedEmails={maintenanceAllowedEmails}
          studentEmailCandidates={studentEmailCandidates}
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
