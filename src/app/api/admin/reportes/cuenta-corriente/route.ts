import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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

  const [profilesRes, entriesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, first_name, last_name, email, whatsapp, role")
      .order("last_name", { ascending: true, nullsFirst: false }),
    supabase
      .from("ledger_entries")
      .select("id, student_id, entry_type, amount, occurred_at, note")
      .order("occurred_at", { ascending: false }),
  ]);

  if (profilesRes.error || entriesRes.error) {
    return NextResponse.json(
      { error: "No se pudieron obtener los datos de cuenta corriente." },
      { status: 500 }
    );
  }

  const allEntries = entriesRes.data ?? [];
  const filteredEntries = allEntries.filter((e) => {
    const dateIso = e.occurred_at.slice(0, 10);
    if (from && dateIso < from) return false;
    if (to && dateIso > to) return false;
    return true;
  });

  const profileIdsWithEntries = new Set(allEntries.map((e) => e.student_id));
  const profiles = (profilesRes.data ?? []).filter(
    (p) => p.role === "student" || profileIdsWithEntries.has(p.id)
  );

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const nameOf = (p: (typeof profiles)[number] | undefined) => {
    if (!p) return "Alumno";
    return (
      `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() ||
      p.email ||
      "Sin nombre"
    );
  };

  // Calcular saldos globales (sobre todos los movimientos para reflejar saldo real actual)
  const balanceMap = new Map<string, { charges: number; payments: number }>();
  for (const p of profiles) balanceMap.set(p.id, { charges: 0, payments: 0 });
  for (const e of allEntries) {
    const agg = balanceMap.get(e.student_id) ?? { charges: 0, payments: 0 };
    if (e.entry_type === "charge") agg.charges += Number(e.amount);
    else agg.payments += Number(e.amount);
    balanceMap.set(e.student_id, agg);
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AulaSync";
  workbook.created = new Date();

  // Hoja 1: Resumen de Saldos
  const summarySheet = workbook.addWorksheet("Resumen de Saldos");
  summarySheet.columns = [
    { header: "Alumno", key: "name", width: 28 },
    { header: "Rol", key: "role", width: 12 },
    { header: "Correo", key: "email", width: 28 },
    { header: "WhatsApp", key: "whatsapp", width: 18 },
    { header: "Total Clases Dictadas", key: "charges", width: 22 },
    { header: "Total Pagos", key: "payments", width: 18 },
    { header: "Saldo Actual", key: "balance", width: 18 },
    { header: "Estado", key: "status", width: 18 },
  ];

  const h1 = summarySheet.getRow(1);
  h1.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h1.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E3A8A" },
  };

  for (const p of profiles) {
    const agg = balanceMap.get(p.id) ?? { charges: 0, payments: 0 };
    const balance = agg.charges - agg.payments;
    const status =
      balance > 0 ? "Pendiente a pagar" : balance < 0 ? "Saldo a favor" : "Al día";

    summarySheet.addRow({
      name: nameOf(p),
      role: p.role === "admin" ? "Admin" : "Alumno",
      email: p.email ?? "",
      whatsapp: p.whatsapp ?? "",
      charges: agg.charges,
      payments: agg.payments,
      balance,
      status,
    });
  }

  summarySheet.getColumn("charges").numFmt = "#,##0.00";
  summarySheet.getColumn("payments").numFmt = "#,##0.00";
  summarySheet.getColumn("balance").numFmt = "#,##0.00";
  summarySheet.views = [{ state: "frozen", ySplit: 1 }];

  // Hoja 2: Libro Mayor (Movimientos filtrados por rango si corresponde)
  const ledgerSheet = workbook.addWorksheet("Libro Mayor");
  ledgerSheet.columns = [
    { header: "Fecha", key: "date", width: 14 },
    { header: "Alumno", key: "student", width: 28 },
    { header: "Tipo", key: "type", width: 18 },
    { header: "Monto", key: "amount", width: 16 },
    { header: "Nota aclaratoria", key: "note", width: 42 },
  ];

  const h2 = ledgerSheet.getRow(1);
  h2.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h2.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F766E" },
  };

  for (const e of filteredEntries) {
    ledgerSheet.addRow({
      date: e.occurred_at.slice(0, 10),
      student: nameOf(profileMap.get(e.student_id)),
      type: e.entry_type === "charge" ? "Clase dictada" : "Pago / Abono",
      amount: e.entry_type === "charge" ? Number(e.amount) : -Number(e.amount),
      note: e.note ?? "",
    });
  }

  ledgerSheet.getColumn("amount").numFmt = "#,##0.00";
  ledgerSheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="aulasync-pagos-cuenta-corriente.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
