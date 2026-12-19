import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { notifyTeacherOfBookingChange } from "@/lib/email/teacher-notifications";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const { searchParams, origin } = new URL(request.url);
  const action = searchParams.get("action");

  if (!UUID_REGEX.test(token) || (action !== "confirm" && action !== "cancel")) {
    return NextResponse.redirect(
      `${origin}/confirmacion/${encodeURIComponent(token)}?result=invalid`
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("respond_booking_confirmation", {
    p_token: token,
    p_action: action,
  });

  if (error) {
    return NextResponse.redirect(
      `${origin}/confirmacion/${encodeURIComponent(token)}?result=error`
    );
  }

  const row = Array.isArray(data) ? data[0] : data;
  const outcome = row?.outcome ?? "not_found";

  if (action === "cancel" && outcome === "cancelled" && row?.slot_date && row?.start_time && row?.end_time) {
    const serviceClient = createServiceRoleClient();
    await notifyTeacherOfBookingChange(serviceClient ?? supabase, {
      eventType: "cancelled",
      studentName: "Alumno (vía enlace de confirmación)",
      subjectName: row.subjects_summary ?? "Clase particular",
      slotDate: row.slot_date,
      startTime: row.start_time,
      endTime: row.end_time,
      wasConfirmed: true,
    });
  }

  const params = new URLSearchParams({ result: outcome });
  if (row?.slot_date) params.set("date", row.slot_date);
  if (row?.start_time) params.set("start", row.start_time.slice(0, 5));
  if (row?.end_time) params.set("end", row.end_time.slice(0, 5));
  if (row?.subjects_summary) params.set("subjects", row.subjects_summary);

  return NextResponse.redirect(
    `${origin}/confirmacion/${encodeURIComponent(token)}?${params.toString()}`
  );
}
