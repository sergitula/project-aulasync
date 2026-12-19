"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { getTodayIsoInTimeZone } from "@/lib/date-utils";
import { formatCurrency } from "@/lib/format-currency";
import { getAppBaseUrl, sendTransactionalEmail } from "@/lib/email/mailer";
import { buildLedgerVoidedEmail } from "@/lib/email/templates";

export interface LedgerActionState {
  error?: string;
  success?: string;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  ambos: "Transferencia y Efectivo",
  otro: "Otro",
};

export async function recordPaymentByAdmin(
  _prev: LedgerActionState,
  formData: FormData
): Promise<LedgerActionState> {
  const { supabase, profile } = await requireAdmin();

  const studentId = String(formData.get("student_id") ?? "");
  const amount = Number(formData.get("amount"));
  const dateIso = String(formData.get("occurred_date") ?? "");
  const methodKey = String(formData.get("payment_method") ?? "transferencia");
  const paymentKind = String(formData.get("payment_kind") ?? "normal");
  const extraNote = String(formData.get("note") ?? "").trim();

  if (!studentId) {
    return { error: "Seleccioná un alumno." };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Ingresá un monto de pago mayor a cero." };
  }

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone")
    .eq("id", 1)
    .single();
  const todayIso = getTodayIsoInTimeZone(
    settings?.timezone ?? "America/Argentina/Buenos_Aires"
  );

  // Si la fecha es hoy, guardamos la fecha y hora exacta actual
  const occurredAt =
    !dateIso || dateIso === todayIso
      ? new Date().toISOString()
      : new Date(`${dateIso}T12:00:00Z`).toISOString();

  const methodLabel = PAYMENT_METHOD_LABELS[methodKey] ?? "Transferencia";
  const kindPrefix =
    paymentKind === "advance" ? "Pago adelantado / Seña · " : "";
  const finalNote = extraNote
    ? `${kindPrefix}${methodLabel} — ${extraNote}`
    : `${kindPrefix}${methodLabel}`;

  const { error } = await supabase.from("ledger_entries").insert({
    student_id: studentId,
    entry_type: "payment",
    amount: Math.round(amount * 100) / 100,
    occurred_at: occurredAt,
    note: finalNote,
    created_by: profile.id,
  });

  if (error) {
    return { error: "No se pudo registrar el pago. Intentá nuevamente." };
  }

  revalidatePath("/admin/cuenta-corriente");
  revalidatePath("/mi-cuenta");
  revalidatePath("/admin");
  return {
    success:
      paymentKind === "advance"
        ? `Pago adelantado registrado (${methodLabel}). El crédito se descontará automáticamente de próximas clases dictadas.`
        : `Pago registrado (${methodLabel}).`,
  };
}

export async function recordManualChargeByAdmin(
  _prev: LedgerActionState,
  formData: FormData
): Promise<LedgerActionState> {
  const { supabase, profile } = await requireAdmin();

  const studentId = String(formData.get("student_id") ?? "");
  const amount = Number(formData.get("amount"));
  const dateIso = String(formData.get("occurred_date") ?? "");
  const reason = String(formData.get("note") ?? "").trim();

  if (!studentId) {
    return { error: "Seleccioná un alumno." };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Ingresá un monto de deuda mayor a cero." };
  }
  if (reason.length < 3) {
    return {
      error: "Indicá un motivo breve (ej. Saldo pendiente previo a AulaSync).",
    };
  }

  const { data: settings } = await supabase
    .from("app_settings")
    .select("timezone")
    .eq("id", 1)
    .single();
  const todayIso = getTodayIsoInTimeZone(
    settings?.timezone ?? "America/Argentina/Buenos_Aires"
  );

  const occurredAt =
    !dateIso || dateIso === todayIso
      ? new Date().toISOString()
      : new Date(`${dateIso}T12:00:00Z`).toISOString();

  const { error } = await supabase.from("ledger_entries").insert({
    student_id: studentId,
    entry_type: "charge",
    booking_id: null,
    amount: Math.round(amount * 100) / 100,
    occurred_at: occurredAt,
    note: `Deuda previa / cargo manual — ${reason}`,
    created_by: profile.id,
  });

  if (error) {
    return {
      error: "No se pudo registrar la deuda previa. Intentá nuevamente.",
    };
  }

  revalidatePath("/admin/cuenta-corriente");
  revalidatePath("/mi-cuenta");
  revalidatePath("/admin");
  return { success: "Deuda previa / cargo manual registrado correctamente." };
}

export async function deleteLedgerEntryByAdmin(
  _prev: LedgerActionState,
  formData: FormData
): Promise<LedgerActionState> {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const notifyStudent = formData.get("notify_student") === "on";

  if (!id) return { error: "Movimiento inválido." };

  const { data: entry } = await supabase
    .from("ledger_entries")
    .select(
      `
      id,
      entry_type,
      amount,
      note,
      student:profiles!ledger_entries_student_id_fkey (
        id,
        first_name,
        last_name,
        email
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (!entry) {
    return { error: "No se encontró el movimiento a anular." };
  }

  const { error } = await supabase.from("ledger_entries").delete().eq("id", id);
  if (error) {
    return { error: "No se pudo anular el movimiento." };
  }

  let mailNotice = "";
  const student = entry.student as unknown as {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  } | null;

  if (notifyStudent && student?.email) {
    const { data: settings } = await supabase
      .from("app_settings")
      .select("currency")
      .eq("id", 1)
      .single();
    const currency = settings?.currency ?? "ARS";
    const studentName =
      `${student.first_name ?? ""} ${student.last_name ?? ""}`.trim() ||
      "alumno";

    const mail = buildLedgerVoidedEmail({
      studentName,
      entryType: entry.entry_type,
      amountFormatted: formatCurrency(Number(entry.amount), currency),
      originalNote: entry.note,
      reason: reason || null,
      accountUrl: `${getAppBaseUrl()}/mi-cuenta`,
    });

    const mailRes = await sendTransactionalEmail({
      to: student.email,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });

    mailNotice =
      mailRes.status === "sent"
        ? ` Se notificó por correo a ${student.email}.`
        : " No se pudo enviar el correo (verificá configuración SMTP/Resend).";
  }

  revalidatePath("/admin/cuenta-corriente");
  revalidatePath("/mi-cuenta");
  return { success: `Movimiento anulado.${mailNotice}` };
}

export async function resetEarningsPeriodByAdmin() {
  const { supabase } = await requireAdmin();
  await supabase
    .from("app_settings")
    .update({ earnings_reset_at: new Date().toISOString() })
    .eq("id", 1);
  revalidatePath("/admin/cuenta-corriente");
}

export async function clearEarningsResetByAdmin() {
  const { supabase } = await requireAdmin();
  await supabase
    .from("app_settings")
    .update({ earnings_reset_at: null })
    .eq("id", 1);
  revalidatePath("/admin/cuenta-corriente");
}
