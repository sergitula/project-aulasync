import { describe, expect, it } from "vitest";
import {
  buildAdminAddedBookingEmail,
  buildAdminRemovedBookingEmail,
  buildConfirmationReminderEmail,
  buildLedgerVoidedEmail,
  buildSlotSuspendedEmail,
  buildTeacherBookingChangeEmail,
  buildTeacherClassReminderEmail,
} from "@/lib/email/templates";

describe("email templates", () => {
  it("genera recordatorio con botones de confirmar y cancelar y duración total", () => {
    const mail = buildConfirmationReminderEmail({
      studentName: "Franco <script>alert(1)</script>",
      slotDate: "2026-12-15",
      startTime: "09:00:00",
      endTime: "10:30:00",
      subjectsSummary: "Matemática, Física",
      topic: "Derivadas",
      confirmUrl: "http://localhost:3000/api/confirmaciones/tok?action=confirm",
      cancelUrl: "http://localhost:3000/api/confirmaciones/tok?action=cancel",
    });

    expect(mail.subject).toContain("Matemática, Física");
    expect(mail.subject).toContain("09:00–10:30");
    expect(mail.html).toContain("Confirmo asistencia");
    expect(mail.html).toContain("No puedo asistir");
    expect(mail.html).toContain("1 h 30 min");
    // Protección XSS en HTML
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.text).toContain("Derivadas");
  });

  it("genera aviso de suspensión incluyendo horarios alternativos y aclarando sin cargo", () => {
    const mail = buildSlotSuspendedEmail({
      studentName: "Lucas",
      slotDate: "2026-12-16",
      startTime: "15:00:00",
      endTime: "16:00:00",
      reason: "Feriado local",
      alternativeSlots: [
        { slotDate: "2026-12-17", startTime: "10:00:00", endTime: "11:00:00" },
      ],
      scheduleUrl: "http://localhost:3000/horarios",
    });

    expect(mail.subject).toContain("suspensión");
    expect(mail.html).toContain("Feriado local");
    expect(mail.html).toContain("10:00 a 11:00");
    expect(mail.html).toContain("no genera ningún cargo");
    expect(mail.text).toContain("http://localhost:3000/horarios");
  });

  it("genera aviso de anulación en cuenta corriente con monto y motivo", () => {
    const mail = buildLedgerVoidedEmail({
      studentName: "Sofía",
      entryType: "payment",
      amountFormatted: "$ 12.000",
      originalNote: "Transferencia",
      reason: "Pago duplicado por error",
      accountUrl: "http://localhost:3000/mi-cuenta",
    });

    expect(mail.subject).toContain("cuenta corriente");
    expect(mail.html).toContain("un pago registrado");
    expect(mail.html).toContain("$ 12.000");
    expect(mail.html).toContain("Pago duplicado por error");
    expect(mail.text).toContain("http://localhost:3000/mi-cuenta");
  });

  it("genera aviso urgente al docente ante cancelación de turno confirmado hoy", () => {
    const mail = buildTeacherBookingChangeEmail({
      eventType: "cancelled",
      isUrgent: true,
      studentName: "Lucas Gómez",
      studentEmail: "lucas@test.com",
      subjectName: "Matemática",
      slotDateLabel: "sábado, 19 de diciembre",
      startTime: "08:00",
      endTime: "09:30",
      modality: "presencial",
      wasConfirmed: true,
      agendaUrl: "http://localhost:3000/admin/horarios",
    });

    expect(mail.subject).toContain("[URGENTE - HOY]");
    expect(mail.subject).toContain("CONFIRMADO");
    expect(mail.html).toContain("Lucas Gómez");
    expect(mail.html).toContain("08:00");
    expect(mail.html).toContain("Presencial");
  });

  it("contra-prueba: aviso no urgente al docente NO incluye prefijo [URGENTE - HOY]", () => {
    const mail = buildTeacherBookingChangeEmail({
      eventType: "booked",
      isUrgent: false,
      studentName: "Ana",
      subjectName: "Química",
      slotDateLabel: "miércoles, 23 de diciembre",
      startTime: "16:00",
      endTime: "17:00",
      modality: "virtual",
      agendaUrl: "http://localhost:3000/admin/horarios",
    });

    expect(mail.subject).not.toContain("[URGENTE - HOY]");
    expect(mail.subject).toContain("Nueva reserva");
    expect(mail.html).toContain("Virtual");
  });

  it("genera recordatorio previo de clase para el docente con antelación y estado", () => {
    const mail = buildTeacherClassReminderEmail({
      studentName: "Sofía",
      subjectName: "Física",
      slotDateLabel: "sábado, 19 de diciembre",
      startTime: "10:00",
      endTime: "11:00",
      modality: "virtual",
      isConfirmed: false,
      leadMinutes: 30,
      agendaUrl: "http://localhost:3000/admin/horarios",
    });

    expect(mail.subject).toContain("10:00–11:00");
    expect(mail.html).toContain("30 min antes");
    expect(mail.html).toContain("Pendiente de confirmación");
    expect(mail.html).toContain("Virtual");
  });

  it("genera correos opcionales de inscripción manual y eliminación de turno por docente", () => {
    const added = buildAdminAddedBookingEmail({
      studentName: "Lucas",
      subjectName: "Química",
      slotDateLabel: "lunes, 21 de diciembre",
      startTime: "15:00",
      endTime: "16:30",
      modality: "presencial",
      classesUrl: "http://localhost:3000/mis-clases",
    });
    expect(added.subject).toContain("Química");
    expect(added.html).toContain("15:00 a 16:30");
    expect(added.html).toContain("Presencial");

    const removed = buildAdminRemovedBookingEmail({
      studentName: "Lucas",
      subjectName: "Química",
      slotDateLabel: "lunes, 21 de diciembre",
      startTime: "15:00",
      endTime: "16:30",
      scheduleUrl: "http://localhost:3000/horarios",
    });
    expect(removed.subject).toContain("dado de baja");
    expect(removed.html).toContain("sin generar ningún cargo");
    expect(removed.text).toContain("http://localhost:3000/horarios");
  });
});
