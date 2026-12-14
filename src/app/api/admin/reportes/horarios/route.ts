import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  formatDurationMinutes,
  formatTimeShort,
  timeToMinutes,
} from "@/lib/date-utils";

const STATUS_ES: Record<string, string> = {
  booked: "Reservada",
  confirmed: "Confirmada",
  cancelled_by_student: "Cancelada por alumno",
  cancelled_by_admin: "Suspendida por docente",
  taught: "Dictada",
  not_taught: "No dictada",
};

interface RawBooking {
  id: string;
  session_group_id: string;
  status: string;
  group_code: string | null;
  topic: string | null;
  is_admin_exception: boolean;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
    shift: "morning" | "afternoon";
  } | null;
  student: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    whatsapp: string | null;
  } | null;
  subject: {
    name: string;
  } | null;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from")?.trim() || null;
  const to = searchParams.get("to")?.trim() || null;

  const { data, error } = await supabase
    .from("bookings")
    .select(
      `
      id,
      session_group_id,
      status,
      group_code,
      topic,
      is_admin_exception,
      slot:schedule_slots!bookings_slot_id_fkey (
        slot_date,
        start_time,
        end_time,
        shift
      ),
      student:profiles!bookings_student_id_fkey (
        first_name,
        last_name,
        email,
        whatsapp
      ),
      subject:subjects!bookings_subject_id_fkey (
        name
      )
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "No se pudieron obtener los datos de horarios." },
      { status: 500 }
    );
  }

  const rawRows = ((data ?? []) as unknown as RawBooking[]).filter((r) => {
    if (!r.slot) return false;
    if (from && r.slot.slot_date < from) return false;
    if (to && r.slot.slot_date > to) return false;
    return true;
  });

  // Agrupar bloques por session_group_id + status
  const sessionMap = new Map<string, RawBooking[]>();
  for (const row of rawRows) {
    const key = `${row.session_group_id}::${row.status}`;
    const list = sessionMap.get(key) ?? [];
    list.push(row);
    sessionMap.set(key, list);
  }

  const sessions = Array.from(sessionMap.values())
    .map((group) => {
      const sorted = [...group].sort((a, b) =>
        (a.slot?.start_time ?? "").localeCompare(b.slot?.start_time ?? "")
      );
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const startTime = first.slot?.start_time ?? "00:00:00";
      const endTime = last.slot?.end_time ?? "00:00:00";
      const durationMin = Math.max(
        0,
        timeToMinutes(endTime) - timeToMinutes(startTime)
      );
      const subjects = Array.from(
        new Set(
          sorted
            .map((g) => g.subject?.name)
            .filter((n): n is string => Boolean(n))
        )
      ).join(", ");

      return {
        slotDate: first.slot?.slot_date ?? "",
        startTime: formatTimeShort(startTime),
        endTime: formatTimeShort(endTime),
        duration: formatDurationMinutes(durationMin),
        shift: first.slot?.shift === "morning" ? "Mañana" : "Tarde",
        studentName: first.student
          ? `${first.student.first_name ?? ""} ${first.student.last_name ?? ""}`.trim() ||
            first.student.email ||
            "Sin nombre"
          : "Sin nombre",
        email: first.student?.email ?? "",
        whatsapp: first.student?.whatsapp ?? "",
        subjects,
        groupCode: first.group_code ?? "",
        topic: first.topic ?? "",
        isException: first.is_admin_exception ? "Sí" : "No",
        status: STATUS_ES[first.status] ?? first.status,
      };
    })
    .sort((a, b) => {
      const cmp = b.slotDate.localeCompare(a.slotDate);
      if (cmp !== 0) return cmp;
      return a.startTime.localeCompare(b.startTime);
    });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AulaSync";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Horarios y Clases");
  sheet.columns = [
    { header: "Fecha", key: "slotDate", width: 14 },
    { header: "Inicio", key: "startTime", width: 10 },
    { header: "Fin", key: "endTime", width: 10 },
    { header: "Duración", key: "duration", width: 14 },
    { header: "Turno", key: "shift", width: 11 },
    { header: "Alumno", key: "studentName", width: 26 },
    { header: "Correo", key: "email", width: 28 },
    { header: "WhatsApp", key: "whatsapp", width: 18 },
    { header: "Materia(s)", key: "subjects", width: 24 },
    { header: "Grupo / Curso", key: "groupCode", width: 16 },
    { header: "Tema", key: "topic", width: 24 },
    { header: "Excepción", key: "isException", width: 12 },
    { header: "Estado", key: "status", width: 22 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E3A8A" },
  };
  headerRow.alignment = { vertical: "middle" };

  for (const s of sessions) {
    sheet.addRow(s);
  }

  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="aulasync-horarios-clases.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
