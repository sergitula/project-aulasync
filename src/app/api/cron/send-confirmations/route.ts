import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { sendPendingConfirmations } from "@/lib/email/send-pending-confirmations";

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
    .select("reminder_dispatch_mode")
    .eq("id", 1)
    .single();

  if (settings?.reminder_dispatch_mode === "manual") {
    return NextResponse.json({
      ok: true,
      skipped: "manual_mode",
      message: "El envío automático está pausado (modo manual activo).",
    });
  }

  const summary = await sendPendingConfirmations(supabase);
  return NextResponse.json({ ok: true, summary });
}

export async function GET(request: Request) {
  return handleCron(request);
}

export async function POST(request: Request) {
  return handleCron(request);
}
