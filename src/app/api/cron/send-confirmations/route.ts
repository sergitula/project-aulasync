import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { sendPendingConfirmations } from "@/lib/email/send-pending-confirmations";
import { sendTeacherUpcomingReminders } from "@/lib/email/teacher-notifications";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

async function handleCron(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceRoleClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor para el cron desatendido.",
      },
      { status: 500 }
    );
  }

  const { data: settings } = await supabase
    .from("app_settings")
    .select("reminder_dispatch_mode, teacher_reminder_enabled")
    .eq("id", 1)
    .single();

  const studentSummary =
    settings?.reminder_dispatch_mode === "manual"
      ? { skipped: "manual_mode" }
      : await sendPendingConfirmations(supabase);

  const teacherSummary = await sendTeacherUpcomingReminders(supabase);

  // Registrar el último pulso exitoso del servicio automático para mostrar su estado en /admin/configuracion
  const checkedAt = new Date().toISOString();
  await supabase
    .from("app_settings")
    .update({ last_cron_run_at: checkedAt })
    .eq("id", 1);

  return NextResponse.json({
    ok: true,
    checkedAt,
    studentReminders: studentSummary,
    teacherReminders: teacherSummary,
  });
}

export async function GET(request: Request) {
  return handleCron(request);
}

export async function POST(request: Request) {
  return handleCron(request);
}
