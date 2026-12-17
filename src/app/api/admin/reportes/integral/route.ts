import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  addDaysIso,
  formatTimeShort,
  getDayOfWeekFromIso,
  getTodayIsoInTimeZone,
  timeToMinutes,
} from "@/lib/date-utils";

const NAVY_DARK = "FF1B365D";
const NAVY_HEADER = "FF2C5282";
const ZEBRA_BG = "FFF7FAFC";
const WHITE_BG = "FFFFFFFF";
const GREEN_BG = "FFD1FAE5";
const AMBER_BG = "FFFEF3C7";
const GRAY_BG = "FFE2E8F0";

function getMondayOfWeekIso(refIso: string): string {
  const dow = getDayOfWeekFromIso(refIso); // 0=Dom, 1=Lun .. 6=Sab
  const offset = dow === 0 ? -6 : 1 - dow;
  return addDaysIso(refIso, offset);
}

interface RawSlotWithBookings {
  id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  shift: "morning" | "afternoon";
  is_blocked: boolean;
  bookings: {
    id: string;
    student_id: string;
    status: string;
    modality: string;
    topic: string | null;
    student: {
      first_name: string | null;
      last_name: string | null;
      email: string | null;
    } | null;
    subject: {
      name: string;
    } | null;
  }[];
}

interface RawAllBooking {
  id: string;
  student_id: string;
  status: string;
  modality: string;
  topic: string | null;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
  } | null;
  subject: {
    name: string;
  } | null;
}

function shortFirstName(
  student:
    | { first_name: string | null; last_name: string | null; email: string | null }
    | null
): string {
  if (!student) return "Alumno";
  const first = student.first_name?.trim() ?? "";
  const lastInitial = student.last_name?.trim()?.[0] ?? "";
  if (first && lastInitial) return `${first} ${lastInitial}.`;
  if (first) return first;
  return student.email?.split("@")[0] ?? "Alumno";
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (me?.role !== "admin") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from")?.trim() || null;
  const to = searchParams.get("to")?.trim() || null;

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone")
    .eq("id", 1)
    .single();

  const timeZone = settings?.timezone ?? "America/Argentina/Buenos_Aires";
  const todayIso = getTodayIsoInTimeZone(timeZone);
  const mondayIso = getMondayOfWeekIso(from ?? todayIso);
  const saturdayIso = addDaysIso(mondayIso, 5);
  const weekDates = Array.from({ length: 6 }, (_, i) =>
    addDaysIso(mondayIso, i)
  );

  const [weekSlotsRes, profilesRes, allBookingsRes, entriesRes] =
    await Promise.all([
      supabase
        .from("schedule_slots")
        .select(
          `
          id,
          slot_date,
          start_time,
          end_time,
          shift,
          is_blocked,
          bookings (
            id,
            student_id,
            status,
            modality,
            topic,
            student:profiles!bookings_student_id_fkey (
              first_name,
              last_name,
              email
            ),
            subject:subjects!bookings_subject_id_fkey (
              name
            )
          )
        `
        )
        .gte("slot_date", mondayIso)
        .lte("slot_date", saturdayIso)
        .order("slot_date", { ascending: true })
        .order("start_time", { ascending: true }),
      supabase
        .from("profiles")
        .select("id, first_name, last_name, email, role, is_active, teacher_notes")
        .order("last_name", { ascending: true, nullsFirst: false }),
      supabase
        .from("bookings")
        .select(
          `
          id,
          student_id,
          status,
          modality,
          topic,
          slot:schedule_slots!bookings_slot_id_fkey (
            slot_date,
            start_time,
            end_time
          ),
          subject:subjects!bookings_subject_id_fkey (
            name
          )
        `
        ),
      supabase
        .from("ledger_entries")
        .select("id, student_id, entry_type, amount, occurred_at"),
    ]);

  if (
    weekSlotsRes.error ||
    profilesRes.error ||
    allBookingsRes.error ||
    entriesRes.error
  ) {
    return NextResponse.json(
      { error: "No se pudieron obtener los datos para el reporte integral." },
      { status: 500 }
    );
  }

  const weekSlots = (weekSlotsRes.data ?? []) as unknown as RawSlotWithBookings[];
  const allBookings = (allBookingsRes.data ?? []) as unknown as RawAllBooking[];
  const allEntries = entriesRes.data ?? [];

  // Filtrar movimientos y clases dictadas por rango de fechas si el docente eligió período
  const filteredEntries = allEntries.filter((e) => {
    const d = e.occurred_at.slice(0, 10);
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  });

  const filteredBookings = allBookings.filter((b) => {
    const d = b.slot?.slot_date;
    if (!d) return false;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AulaSync";
  workbook.created = new Date();

  // ===========================================================================
  // HOJA 1: AGENDA SEMANAL (Grilla visual Lunes-Sábado + fórmulas COUNTIF)
  // ===========================================================================
  const agendaSheet = workbook.addWorksheet("Agenda Semanal");
  agendaSheet.columns = [
    { width: 16 },
    { width: 12 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
  ];

  agendaSheet.mergeCells("A1:H1");
  const title1 = agendaSheet.getCell("A1");
  title1.value = "AGENDA SEMANAL DE CLASES PARTICULARES — AULASYNC";
  title1.font = { bold: true, size: 13, color: { argb: WHITE_BG } };
  title1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY_DARK } };
  title1.alignment = { vertical: "middle", horizontal: "left" };
  agendaSheet.getRow(1).height = 26;

  agendaSheet.getCell("A2").value = "Semana del:";
  agendaSheet.getCell("A2").font = { bold: true };
  agendaSheet.getCell("B2").value = mondayIso;
  agendaSheet.mergeCells("C2:H2");
  agendaSheet.getCell("C2").value =
    "Generado automáticamente desde AulaSync. Cada bloque de 30 min equivale a 0,5 hs en las fórmulas de resumen.";
  agendaSheet.getCell("C2").font = { italic: true, size: 10, color: { argb: "FF475569" } };

  const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const headerRow = agendaSheet.getRow(4);
  headerRow.values = [
    "Horario",
    "Turno",
    ...dayNames.map((d, idx) => `${d} (${weekDates[idx].slice(8, 10)}/${weekDates[idx].slice(5, 7)})`),
  ];
  headerRow.font = { bold: true, color: { argb: WHITE_BG } };
  headerRow.height = 22;
  for (let col = 1; col <= 8; col++) {
    const cell = headerRow.getCell(col);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY_HEADER } };
    cell.alignment = { vertical: "middle", horizontal: col <= 2 ? "center" : "center" };
  }

  // Recolectar filas horarias únicas de la semana (o usar plantilla estándar 08:00-22:00 si está vacía)
  const timeRowMap = new Map<string, { start: string; end: string; shift: "morning" | "afternoon" }>();
  for (const s of weekSlots) {
    const key = `${s.start_time}-${s.end_time}`;
    if (!timeRowMap.has(key)) {
      timeRowMap.set(key, { start: s.start_time, end: s.end_time, shift: s.shift });
    }
  }
  const sortedTimeRows = Array.from(timeRowMap.values()).sort((a, b) =>
    a.start.localeCompare(b.start)
  );

  // Lookup rápido slot por fecha + hora
  const slotLookup = new Map<string, RawSlotWithBookings>();
  for (const s of weekSlots) {
    slotLookup.set(`${s.slot_date}::${s.start_time}-${s.end_time}`, s);
  }

  let currentRowIdx = 5;
  const firstDataRow = 5;
  let insertedMiddayBreak = false;

  if (sortedTimeRows.length === 0) {
    agendaSheet.mergeCells("A5:H5");
    agendaSheet.getCell("A5").value =
      "Sin franjas generadas para esta semana. Generá turnos desde Panel docente → Agenda → Plantilla semanal.";
    agendaSheet.getCell("A5").alignment = { horizontal: "center" };
    currentRowIdx = 6;
  } else {
    for (let idx = 0; idx < sortedTimeRows.length; idx++) {
      const tr = sortedTimeRows[idx];
      if (!insertedMiddayBreak && tr.shift === "afternoon" && idx > 0) {
        insertedMiddayBreak = true;
        agendaSheet.mergeCells(`A${currentRowIdx}:H${currentRowIdx}`);
        const pauseCell = agendaSheet.getCell(`A${currentRowIdx}`);
        pauseCell.value = "PAUSA MEDIODÍA";
        pauseCell.font = { bold: true, size: 10, color: { argb: "FF334155" } };
        pauseCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GRAY_BG } };
        pauseCell.alignment = { horizontal: "center", vertical: "middle" };
        currentRowIdx += 1;
      }

      const row = agendaSheet.getRow(currentRowIdx);
      const isZebra = currentRowIdx % 2 === 0;
      const baseFill = isZebra ? ZEBRA_BG : WHITE_BG;

      const rowValues: string[] = [
        `${formatTimeShort(tr.start)} - ${formatTimeShort(tr.end)}`,
        tr.shift === "morning" ? "Mañana" : "Tarde",
      ];

      for (const dateIso of weekDates) {
        const sl = slotLookup.get(`${dateIso}::${tr.start}-${tr.end}`);
        if (!sl) {
          rowValues.push("—");
          continue;
        }
        if (sl.is_blocked) {
          rowValues.push("Bloqueado");
          continue;
        }
        const active = sl.bookings.filter(
          (b) => b.status === "confirmed" || b.status === "booked" || b.status === "taught"
        );
        if (active.length === 0) {
          rowValues.push("Disponible");
        } else {
          const confirmedOrTaught = active.filter(
            (b) => b.status === "confirmed" || b.status === "taught"
          );
          const list = confirmedOrTaught.length > 0 ? confirmedOrTaught : active;
          const prefix = confirmedOrTaught.length > 0 ? "Clase" : "Pendiente";
          const names = list
            .map((b) => {
              const mod = b.modality === "virtual" ? " (V)" : "";
              return `${shortFirstName(b.student)}${mod}`;
            })
            .join(", ");
          rowValues.push(`${prefix}: ${names}`);
        }
      }

      row.values = rowValues;
      for (let col = 1; col <= 8; col++) {
        const cell = row.getCell(col);
        const txt = String(cell.value ?? "");
        let fg = baseFill;
        if (txt.startsWith("Clase:")) fg = GREEN_BG;
        else if (txt.startsWith("Pendiente:")) fg = AMBER_BG;
        else if (txt === "Bloqueado") fg = "FFFEE2E2";

        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fg } };
        cell.alignment = { vertical: "middle", horizontal: col <= 2 ? "center" : "center" };
      }

      currentRowIdx += 1;
    }
  }

  const lastDataRow = Math.max(firstDataRow, currentRowIdx - 1);
  const summaryTitleRow = lastDataRow + 2;
  agendaSheet.mergeCells(`A${summaryTitleRow}:H${summaryTitleRow}`);
  const sTitle = agendaSheet.getCell(`A${summaryTitleRow}`);
  sTitle.value = "RESUMEN AUTOMÁTICO DE HORAS SEMANALES (Cada bloque = 0,5 hs)";
  sTitle.font = { bold: true, color: { argb: WHITE_BG } };
  sTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY_DARK } };

  const confirmedSummaryRow = summaryTitleRow + 1;
  const pendingSummaryRow = summaryTitleRow + 2;
  const availSummaryRow = summaryTitleRow + 3;

  const colLetters = ["C", "D", "E", "F", "G", "H"];
  const addSummaryRow = (
    rowIdx: number,
    label: string,
    pattern: string,
    fillArgb: string
  ) => {
    agendaSheet.mergeCells(`A${rowIdx}:B${rowIdx}`);
    const labelCell = agendaSheet.getCell(`A${rowIdx}`);
    labelCell.value = label;
    labelCell.font = { bold: true };
    labelCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillArgb } };

    for (const colLetter of colLetters) {
      const c = agendaSheet.getCell(`${colLetter}${rowIdx}`);
      c.value = {
        formula: `COUNTIF(${colLetter}${firstDataRow}:${colLetter}${lastDataRow},"${pattern}")*0.5`,
      };
      c.numFmt = "0.0";
      c.alignment = { horizontal: "center" };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillArgb } };
    }
  };

  addSummaryRow(confirmedSummaryRow, "Horas de Clase Confirmadas / Dictadas", "Clase*", GREEN_BG);
  addSummaryRow(pendingSummaryRow, "Horas Pendientes de Confirmar", "Pendiente*", AMBER_BG);
  addSummaryRow(availSummaryRow, "Horas Disponibles p/ Alumnos", "Disponible", WHITE_BG);

  agendaSheet.views = [{ state: "frozen", xSplit: 2, ySplit: 4 }];

  // ===========================================================================
  // HOJA 2: ALUMNOS Y PAGOS (Control de alumnos, horas, temario y facturación)
  // ===========================================================================
  const studentsSheet = workbook.addWorksheet("Alumnos y Pagos");
  studentsSheet.columns = [
    { width: 26 }, // A Alumno
    { width: 26 }, // B Materias
    { width: 14 }, // C Modalidad
    { width: 16 }, // D Horas Dadas
    { width: 18 }, // E Total a Cobrar
    { width: 18 }, // F Monto Pagado
    { width: 18 }, // G Saldo Pendiente
    { width: 16 }, // H Estado de Pago
    { width: 38 }, // I Último Tema Visto / Notas
  ];

  studentsSheet.mergeCells("A1:I1");
  const title2 = studentsSheet.getCell("A1");
  title2.value =
    from || to
      ? `CONTROL DE ALUMNOS, TEMARIO Y FACTURACIÓN (${from ?? "Inicio"} a ${to ?? "Hoy"})`
      : "CONTROL DE ALUMNOS, TEMARIO Y FACTURACIÓN (HISTORIAL COMPLETO)";
  title2.font = { bold: true, size: 13, color: { argb: WHITE_BG } };
  title2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY_DARK } };
  studentsSheet.getRow(1).height = 26;

  const h2 = studentsSheet.getRow(3);
  h2.values = [
    "Alumno",
    "Materias",
    "Modalidad",
    "Horas Dadas",
    "Total a Cobrar ($)",
    "Monto Pagado ($)",
    "Saldo Pendiente ($)",
    "Estado de Pago",
    "Último Tema Visto / Notas",
  ];
  h2.font = { bold: true, color: { argb: WHITE_BG } };
  h2.height = 22;
  for (let col = 1; col <= 9; col++) {
    const c = h2.getCell(col);
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY_HEADER } };
    c.alignment = { vertical: "middle", horizontal: col >= 4 && col <= 8 ? "center" : "left" };
  }

  // Consolidar métricas por alumno
  const studentStats = new Map<
    string,
    {
      subjects: Set<string>;
      presencialCount: number;
      virtualCount: number;
      taughtMinutes: number;
      charges: number;
      payments: number;
      lastTopic: string | null;
      lastTopicDate: string;
    }
  >();

  const ensureStats = (studentId: string) => {
    let s = studentStats.get(studentId);
    if (!s) {
      s = {
        subjects: new Set(),
        presencialCount: 0,
        virtualCount: 0,
        taughtMinutes: 0,
        charges: 0,
        payments: 0,
        lastTopic: null,
        lastTopicDate: "",
      };
      studentStats.set(studentId, s);
    }
    return s;
  };

  for (const b of filteredBookings) {
    const st = ensureStats(b.student_id);
    if (b.subject?.name) st.subjects.add(b.subject.name);
    if (b.modality === "virtual") st.virtualCount += 1;
    else st.presencialCount += 1;

    if (b.status === "taught" && b.slot) {
      const mins =
        timeToMinutes(b.slot.end_time) - timeToMinutes(b.slot.start_time);
      if (mins > 0) st.taughtMinutes += mins;
    }

    if (b.topic && b.slot && b.slot.slot_date >= st.lastTopicDate) {
      st.lastTopic = b.topic;
      st.lastTopicDate = b.slot.slot_date;
    }
  }

  for (const e of filteredEntries) {
    const st = ensureStats(e.student_id);
    if (e.entry_type === "charge") st.charges += Number(e.amount);
    else st.payments += Number(e.amount);
  }

  const allProfiles = profilesRes.data ?? [];
  const visibleProfiles = allProfiles.filter(
    (p) =>
      (p.role === "student" && p.is_active) ||
      studentStats.has(p.id)
  );

  const firstStudentRow = 4;
  let studentRowIdx = firstStudentRow;

  for (const p of visibleProfiles) {
    const st = studentStats.get(p.id);
    const fullName =
      `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() ||
      p.email ||
      "Sin nombre";
    const subjectsText = st ? Array.from(st.subjects).join(" / ") : "";
    const modalityText =
      st && st.virtualCount > 0 && st.presencialCount > 0
        ? "Mixta"
        : st && st.virtualCount > 0
          ? "Virtual"
          : "Presencial";
    const hoursGiven = st ? Number((st.taughtMinutes / 60).toFixed(2)) : 0;
    const totalCharges = st ? st.charges : 0;
    const totalPayments = st ? st.payments : 0;
    const notesParts = [
      st?.lastTopic ? `Últ. tema: ${st.lastTopic}` : null,
      p.teacher_notes ? p.teacher_notes : null,
    ].filter(Boolean);

    const row = studentsSheet.getRow(studentRowIdx);
    row.getCell(1).value = fullName;
    row.getCell(2).value = subjectsText;
    row.getCell(3).value = modalityText;
    row.getCell(4).value = hoursGiven;
    row.getCell(5).value = totalCharges;
    row.getCell(6).value = totalPayments;
    row.getCell(7).value = { formula: `E${studentRowIdx}-F${studentRowIdx}` };
    row.getCell(8).value = {
      formula: `IF(AND(E${studentRowIdx}=0,F${studentRowIdx}=0),"Sin Clases",IF(G${studentRowIdx}<0,"A favor",IF(G${studentRowIdx}=0,"Pagado",IF(F${studentRowIdx}>0,"Parcial","Pendiente"))))`,
    };
    row.getCell(9).value = notesParts.join(" · ");

    row.getCell(4).numFmt = "0.0";
    row.getCell(5).numFmt = "$ #,##0";
    row.getCell(6).numFmt = "$ #,##0";
    row.getCell(7).numFmt = "$ #,##0";

    const fill = studentRowIdx % 2 === 0 ? WHITE_BG : ZEBRA_BG;
    for (let col = 1; col <= 9; col++) {
      row.getCell(col).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: fill },
      };
    }

    studentRowIdx += 1;
  }

  const lastStudentRow = Math.max(firstStudentRow, studentRowIdx - 1);
  const totalsRowIdx = studentRowIdx;
  const totalsRow = studentsSheet.getRow(totalsRowIdx);
  totalsRow.getCell(1).value = "TOTALES DEL PERÍODO";
  if (visibleProfiles.length > 0) {
    totalsRow.getCell(4).value = { formula: `SUM(D${firstStudentRow}:D${lastStudentRow})` };
    totalsRow.getCell(5).value = { formula: `SUM(E${firstStudentRow}:E${lastStudentRow})` };
    totalsRow.getCell(6).value = { formula: `SUM(F${firstStudentRow}:F${lastStudentRow})` };
    totalsRow.getCell(7).value = { formula: `SUM(G${firstStudentRow}:G${lastStudentRow})` };
  } else {
    totalsRow.getCell(4).value = 0;
    totalsRow.getCell(5).value = 0;
    totalsRow.getCell(6).value = 0;
    totalsRow.getCell(7).value = 0;
  }
  totalsRow.getCell(4).numFmt = "0.0";
  totalsRow.getCell(5).numFmt = "$ #,##0";
  totalsRow.getCell(6).numFmt = "$ #,##0";
  totalsRow.getCell(7).numFmt = "$ #,##0";
  totalsRow.font = { bold: true, color: { argb: WHITE_BG } };
  for (let col = 1; col <= 9; col++) {
    totalsRow.getCell(col).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: NAVY_DARK },
    };
  }

  studentsSheet.views = [{ state: "frozen", xSplit: 1, ySplit: 3 }];

  // ===========================================================================
  // HOJA 3: PANEL RESUMEN (KPIs y distribución semanal vinculados por fórmula)
  // ===========================================================================
  const summarySheet = workbook.addWorksheet("Panel Resumen");
  summarySheet.columns = [
    { width: 34 },
    { width: 22 },
    { width: 22 },
  ];

  summarySheet.mergeCells("A1:C1");
  const title3 = summarySheet.getCell("A1");
  title3.value = "PANEL DE PRODUCTIVIDAD E INGRESOS — AULASYNC";
  title3.font = { bold: true, size: 13, color: { argb: WHITE_BG } };
  title3.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY_DARK } };
  summarySheet.getRow(1).height = 26;

  const kpiHeader = summarySheet.getRow(3);
  kpiHeader.values = ["INDICADOR CLAVE", "VALOR ACTUAL"];
  kpiHeader.font = { bold: true, color: { argb: WHITE_BG } };
  for (let col = 1; col <= 2; col++) {
    kpiHeader.getCell(col).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: NAVY_HEADER },
    };
  }

  const kpis: { label: string; formula: string; numFmt: string }[] = [
    {
      label: "Horas Semanales Confirmadas / Dictadas",
      formula: `SUM('Agenda Semanal'!C${confirmedSummaryRow}:H${confirmedSummaryRow})`,
      numFmt: '0.0 "hs"',
    },
    {
      label: "Horas Semanales Disponibles",
      formula: `SUM('Agenda Semanal'!C${availSummaryRow}:H${availSummaryRow})`,
      numFmt: '0.0 "hs"',
    },
    {
      label: "Total Horas Dictadas (Período)",
      formula: `'Alumnos y Pagos'!D${totalsRowIdx}`,
      numFmt: '0.0 "hs"',
    },
    {
      label: "Total Facturado (Período)",
      formula: `'Alumnos y Pagos'!E${totalsRowIdx}`,
      numFmt: "$ #,##0",
    },
    {
      label: "Total Cobrado (Período)",
      formula: `'Alumnos y Pagos'!F${totalsRowIdx}`,
      numFmt: "$ #,##0",
    },
    {
      label: "Saldo Pendiente de Cobro",
      formula: `'Alumnos y Pagos'!G${totalsRowIdx}`,
      numFmt: "$ #,##0",
    },
  ];

  kpis.forEach((kpi, idx) => {
    const r = summarySheet.getRow(4 + idx);
    r.getCell(1).value = kpi.label;
    r.getCell(1).font = { bold: true };
    r.getCell(2).value = { formula: kpi.formula };
    r.getCell(2).numFmt = kpi.numFmt;
    r.getCell(2).alignment = { horizontal: "right" };
    const fg = idx % 2 === 0 ? ZEBRA_BG : WHITE_BG;
    r.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: fg } };
    r.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: fg } };
  });

  // Distribución diaria Lunes a Sábado
  const distHeader = summarySheet.getRow(12);
  distHeader.values = ["Día", "Confirmadas (hs)", "Disponibles (hs)"];
  distHeader.font = { bold: true, color: { argb: WHITE_BG } };
  for (let col = 1; col <= 3; col++) {
    distHeader.getCell(col).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: NAVY_HEADER },
    };
  }

  dayNames.forEach((dayName, idx) => {
    const colLetter = colLetters[idx];
    const r = summarySheet.getRow(13 + idx);
    r.getCell(1).value = dayName;
    r.getCell(2).value = {
      formula: `'Agenda Semanal'!${colLetter}${confirmedSummaryRow}`,
    };
    r.getCell(3).value = {
      formula: `'Agenda Semanal'!${colLetter}${availSummaryRow}`,
    };
    r.getCell(2).numFmt = "0.0";
    r.getCell(3).numFmt = "0.0";
    r.getCell(2).alignment = { horizontal: "center" };
    r.getCell(3).alignment = { horizontal: "center" };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="aulasync-reporte-integral-${mondayIso}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
