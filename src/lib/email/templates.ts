import {
  formatDurationMinutes,
  formatIsoDateLong,
  formatTimeShort,
  timeToMinutes,
} from "@/lib/date-utils";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildConfirmationReminderEmail(params: {
  studentName: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  subjectsSummary: string;
  modality?: "presencial" | "virtual" | null;
  topic?: string | null;
  confirmUrl: string;
  cancelUrl: string;
}) {
  const modalityLabel =
    params.modality === "virtual"
      ? "Virtual"
      : params.modality === "presencial"
        ? "Presencial"
        : null;
  const dateLabel = formatIsoDateLong(params.slotDate);
  const durationMin =
    timeToMinutes(params.endTime) - timeToMinutes(params.startTime);
  const durationLabel =
    durationMin > 0 ? ` (${formatDurationMinutes(durationMin)})` : "";
  const timeLabel = `${formatTimeShort(params.startTime)} a ${formatTimeShort(params.endTime)}${durationLabel}`;
  const subject = `Confirmá tu clase de ${params.subjectsSummary} — ${dateLabel} (${formatTimeShort(params.startTime)}–${formatTimeShort(params.endTime)})`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; padding: 24px;">
      <p style="font-weight: 700; color: #1E3A8A; font-size: 15px; margin: 0 0 16px;">AulaSync</p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Recordatorio de clase</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
        Hola ${escapeHtml(params.studentName)}, te recordamos tu clase programada:
      </p>
      <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px; margin: 0 0 20px; font-size: 14px; line-height: 1.6;">
        <div><strong>Fecha:</strong> ${escapeHtml(dateLabel)}</div>
        <div><strong>Horario:</strong> ${escapeHtml(timeLabel)}</div>
        <div><strong>Materia(s):</strong> ${escapeHtml(params.subjectsSummary)}</div>
        ${modalityLabel ? `<div><strong>Modalidad:</strong> ${escapeHtml(modalityLabel)}</div>` : ""}
        ${params.topic ? `<div><strong>Tema:</strong> ${escapeHtml(params.topic)}</div>` : ""}
      </div>
      <p style="font-size: 14px; color: #334155; margin: 0 0 16px;">
        Por favor, confirmá tu asistencia con un clic. Si no podés asistir, tu lugar se liberará al instante para otro alumno:
      </p>
      <div style="margin: 0 0 24px;">
        <a href="${escapeHtml(params.confirmUrl)}" style="display: inline-block; background: #0F766E; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 8px; margin-right: 10px; margin-bottom: 8px;">
          Confirmo asistencia
        </a>
        <a href="${escapeHtml(params.cancelUrl)}" style="display: inline-block; background: #FFFFFF; color: #B91C1C; border: 1px solid #FECACA; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 8px; margin-bottom: 8px;">
          No puedo asistir
        </a>
      </div>
      <p style="font-size: 12px; color: #64748B; margin: 0;">
        Este correo fue enviado automáticamente por AulaSync.
      </p>
    </div>
  `.trim();

  const text = [
    `Hola ${params.studentName}, te recordamos tu clase en AulaSync:`,
    `Fecha: ${dateLabel}`,
    `Horario: ${timeLabel}`,
    `Materia(s): ${params.subjectsSummary}`,
    modalityLabel ? `Modalidad: ${modalityLabel}` : null,
    params.topic ? `Tema: ${params.topic}` : null,
    "",
    `Confirmo asistencia: ${params.confirmUrl}`,
    `No puedo asistir (liberar cupo): ${params.cancelUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}

export function buildSlotSuspendedEmail(params: {
  studentName: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  reason?: string | null;
  alternativeSlots: { slotDate: string; startTime: string; endTime: string }[];
  scheduleUrl: string;
}) {
  const dateLabel = formatIsoDateLong(params.slotDate);
  const timeLabel = `${formatTimeShort(params.startTime)} a ${formatTimeShort(params.endTime)}`;
  const subject = `Aviso de suspensión de turno — ${dateLabel} (${formatTimeShort(params.startTime)})`;

  const alternativesHtml =
    params.alternativeSlots.length > 0
      ? `
        <p style="font-size: 14px; color: #334155; margin: 0 0 10px;">
          Estos son algunos de los próximos horarios disponibles para reprogramar:
        </p>
        <ul style="margin: 0 0 20px; padding-left: 18px; font-size: 14px; color: #0F172A; line-height: 1.7;">
          ${params.alternativeSlots
            .map(
              (alt) =>
                `<li>${escapeHtml(formatIsoDateLong(alt.slotDate))} — ${escapeHtml(formatTimeShort(alt.startTime))} a ${escapeHtml(formatTimeShort(alt.endTime))}</li>`
            )
            .join("")}
        </ul>
      `
      : "";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; padding: 24px;">
      <p style="font-weight: 700; color: #1E3A8A; font-size: 15px; margin: 0 0 16px;">AulaSync</p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Tu turno fue suspendido</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
        Hola ${escapeHtml(params.studentName)}, te avisamos que el docente deshabilitó el turno del <strong>${escapeHtml(dateLabel)}</strong> (${escapeHtml(timeLabel)}).
      </p>
      ${
        params.reason
          ? `<p style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; padding: 12px; font-size: 13px; color: #991B1B; margin: 0 0 18px;"><strong>Motivo:</strong> ${escapeHtml(params.reason)}</p>`
          : ""
      }
      ${alternativesHtml}
      <div style="margin: 0 0 24px;">
        <a href="${escapeHtml(params.scheduleUrl)}" style="display: inline-block; background: #1E3A8A; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 8px;">
          Ver horarios disponibles y reprogramar
        </a>
      </div>
      <p style="font-size: 12px; color: #64748B; margin: 0;">
        La reserva suspendida no genera ningún cargo en tu cuenta corriente.
      </p>
    </div>
  `.trim();

  const text = [
    `Hola ${params.studentName},`,
    `El docente deshabilitó tu turno del ${dateLabel} (${timeLabel}).`,
    params.reason ? `Motivo: ${params.reason}` : null,
    "",
    params.alternativeSlots.length > 0
      ? "Próximos horarios disponibles:\n" +
        params.alternativeSlots
          .map(
            (a) =>
              `- ${formatIsoDateLong(a.slotDate)} (${formatTimeShort(a.startTime)} a ${formatTimeShort(a.endTime)})`
          )
          .join("\n")
      : null,
    "",
    `Ver horarios disponibles: ${params.scheduleUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}

export function buildLedgerVoidedEmail(params: {
  studentName: string;
  entryType: "charge" | "payment";
  amountFormatted: string;
  originalNote?: string | null;
  reason?: string | null;
  accountUrl: string;
}) {
  const typeLabel =
    params.entryType === "payment" ? "un pago registrado" : "un cargo por clase";
  const subject = `Actualización en tu cuenta corriente — AulaSync`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; padding: 24px;">
      <p style="font-weight: 700; color: #1E3A8A; font-size: 15px; margin: 0 0 16px;">AulaSync</p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Ajuste en tu cuenta corriente</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
        Hola ${escapeHtml(params.studentName)}, te informamos que el docente anuló ${escapeHtml(typeLabel)} por <strong>${escapeHtml(params.amountFormatted)}</strong> en tu cuenta corriente.
      </p>
      ${
        params.originalNote
          ? `<p style="font-size: 13px; color: #475569; margin: 0 0 8px;"><strong>Detalle original:</strong> ${escapeHtml(params.originalNote)}</p>`
          : ""
      }
      ${
        params.reason
          ? `<p style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px; font-size: 13px; color: #334155; margin: 0 0 18px;"><strong>Motivo del ajuste:</strong> ${escapeHtml(params.reason)}</p>`
          : ""
      }
      <div style="margin: 18px 0 24px;">
        <a href="${escapeHtml(params.accountUrl)}" style="display: inline-block; background: #1E3A8A; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 8px;">
          Ver mi cuenta corriente
        </a>
      </div>
      <p style="font-size: 12px; color: #64748B; margin: 0;">
        Ante cualquier consulta, podés responder directamente al docente.
      </p>
    </div>
  `.trim();

  const text = [
    `Hola ${params.studentName},`,
    `El docente anuló ${typeLabel} por ${params.amountFormatted} en tu cuenta corriente.`,
    params.originalNote ? `Detalle original: ${params.originalNote}` : null,
    params.reason ? `Motivo del ajuste: ${params.reason}` : null,
    `Consultá tu saldo actualizado en: ${params.accountUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}

export function buildTeacherBookingChangeEmail(params: {
  eventType: "booked" | "cancelled";
  isUrgent: boolean;
  studentName: string;
  studentEmail?: string | null;
  subjectName: string;
  slotDateLabel: string;
  startTime: string;
  endTime: string;
  modality?: "presencial" | "virtual";
  wasConfirmed?: boolean;
  agendaUrl: string;
}) {
  const urgentPrefix = params.isUrgent ? "[URGENTE - HOY] " : "";
  const actionLabel =
    params.eventType === "booked"
      ? "Nueva reserva de turno"
      : params.wasConfirmed
        ? "Cancelación de turno CONFIRMADO"
        : "Cancelación de turno";
  const modalityLabel =
    params.modality === "virtual" ? "Virtual" : "Presencial";
  const subject = `${urgentPrefix}${actionLabel}: ${params.studentName} (${params.startTime}–${params.endTime}) — AulaSync`;

  const accentBg =
    params.eventType === "cancelled" ? "#FEF2F2" : "#ECFDF5";
  const accentBorder =
    params.eventType === "cancelled" ? "#FECACA" : "#A7F3D0";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; padding: 24px;">
      <p style="font-weight: 700; color: #1E3A8A; font-size: 15px; margin: 0 0 16px;">AulaSync · Aviso Docente</p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">${escapeHtml(urgentPrefix + actionLabel)}</h1>
      <div style="background: ${accentBg}; border: 1px solid ${accentBorder}; border-radius: 10px; padding: 14px 16px; margin: 0 0 18px; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0;"><strong>Alumno:</strong> ${escapeHtml(params.studentName)}${
          params.studentEmail ? ` (${escapeHtml(params.studentEmail)})` : ""
        }</p>
        <p style="margin: 4px 0 0;"><strong>Fecha:</strong> ${escapeHtml(params.slotDateLabel)}</p>
        <p style="margin: 4px 0 0;"><strong>Horario:</strong> ${escapeHtml(params.startTime)} a ${escapeHtml(params.endTime)}</p>
        <p style="margin: 4px 0 0;"><strong>Materia:</strong> ${escapeHtml(params.subjectName)} · <strong>Modalidad:</strong> ${escapeHtml(modalityLabel)}</p>
      </div>
      <div style="margin: 18px 0 24px;">
        <a href="${escapeHtml(params.agendaUrl)}" style="display: inline-block; background: #1E3A8A; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 8px;">
          Abrir Agenda docente
        </a>
      </div>
    </div>
  `.trim();

  const text = [
    `${urgentPrefix}${actionLabel} — AulaSync`,
    `Alumno: ${params.studentName}${params.studentEmail ? ` (${params.studentEmail})` : ""}`,
    `Fecha: ${params.slotDateLabel}`,
    `Horario: ${params.startTime} a ${params.endTime}`,
    `Materia: ${params.subjectName} (${modalityLabel})`,
    `Ver Agenda: ${params.agendaUrl}`,
  ].join("\n");

  return { subject, html, text };
}

export function buildTeacherClassReminderEmail(params: {
  studentName: string;
  subjectName: string;
  slotDateLabel: string;
  startTime: string;
  endTime: string;
  modality?: "presencial" | "virtual";
  isConfirmed: boolean;
  leadMinutes: number;
  agendaUrl: string;
}) {
  const modalityLabel =
    params.modality === "virtual" ? "Virtual" : "Presencial";
  const statusLabel = params.isConfirmed
    ? "Confirmado por el alumno"
    : "Pendiente de confirmación";
  const subject = `Recordatorio de clase (${params.startTime}–${params.endTime}): ${params.studentName} — AulaSync`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; padding: 24px;">
      <p style="font-weight: 700; color: #1E3A8A; font-size: 15px; margin: 0 0 16px;">AulaSync · Recordatorio Docente</p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Tu próxima clase comienza pronto</h1>
      <p style="font-size: 14px; color: #334155; margin: 0 0 16px;">
        Recordatorio programado (${params.leadMinutes} min antes del inicio):
      </p>
      <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 14px 16px; margin: 0 0 18px; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0;"><strong>Alumno:</strong> ${escapeHtml(params.studentName)}</p>
        <p style="margin: 4px 0 0;"><strong>Fecha:</strong> ${escapeHtml(params.slotDateLabel)}</p>
        <p style="margin: 4px 0 0;"><strong>Horario:</strong> ${escapeHtml(params.startTime)} a ${escapeHtml(params.endTime)}</p>
        <p style="margin: 4px 0 0;"><strong>Materia:</strong> ${escapeHtml(params.subjectName)} · <strong>Modalidad:</strong> ${escapeHtml(modalityLabel)}</p>
        <p style="margin: 4px 0 0;"><strong>Estado:</strong> ${escapeHtml(statusLabel)}</p>
      </div>
      <div style="margin: 18px 0 24px;">
        <a href="${escapeHtml(params.agendaUrl)}" style="display: inline-block; background: #0F766E; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 8px;">
          Ver en Agenda
        </a>
      </div>
    </div>
  `.trim();

  const text = [
    `Recordatorio de clase (${params.leadMinutes} min antes) — AulaSync`,
    `Alumno: ${params.studentName}`,
    `Fecha: ${params.slotDateLabel} · ${params.startTime} a ${params.endTime}`,
    `Materia: ${params.subjectName} (${modalityLabel})`,
    `Estado: ${statusLabel}`,
    `Agenda: ${params.agendaUrl}`,
  ].join("\n");

  return { subject, html, text };
}

export function buildAdminAddedBookingEmail(params: {
  studentName: string;
  subjectName: string;
  slotDateLabel: string;
  startTime: string;
  endTime: string;
  modality?: "presencial" | "virtual";
  classesUrl: string;
}) {
  const modalityLabel =
    params.modality === "virtual" ? "Virtual" : "Presencial";
  const subject = `El docente te asignó un turno: ${params.subjectName} (${params.startTime}–${params.endTime}) — AulaSync`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; padding: 24px;">
      <p style="font-weight: 700; color: #1E3A8A; font-size: 15px; margin: 0 0 16px;">AulaSync</p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Te inscribieron en un turno</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
        Hola ${escapeHtml(params.studentName)}, el docente te registró manualmente en el siguiente turno:
      </p>
      <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 10px; padding: 14px 16px; margin: 0 0 18px; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0;"><strong>Fecha:</strong> ${escapeHtml(params.slotDateLabel)}</p>
        <p style="margin: 4px 0 0;"><strong>Horario:</strong> ${escapeHtml(params.startTime)} a ${escapeHtml(params.endTime)}</p>
        <p style="margin: 4px 0 0;"><strong>Materia:</strong> ${escapeHtml(params.subjectName)} · <strong>Modalidad:</strong> ${escapeHtml(modalityLabel)}</p>
      </div>
      <div style="margin: 18px 0 24px;">
        <a href="${escapeHtml(params.classesUrl)}" style="display: inline-block; background: #1E3A8A; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 8px;">
          Ver mis clases
        </a>
      </div>
    </div>
  `.trim();

  const text = [
    `Hola ${params.studentName},`,
    `El docente te inscribió manualmente en un turno:`,
    `Fecha: ${params.slotDateLabel} · ${params.startTime} a ${params.endTime}`,
    `Materia: ${params.subjectName} (${modalityLabel})`,
    `Ver tus clases en: ${params.classesUrl}`,
  ].join("\n");

  return { subject, html, text };
}

export function buildAdminRemovedBookingEmail(params: {
  studentName: string;
  subjectName: string;
  slotDateLabel: string;
  startTime: string;
  endTime: string;
  scheduleUrl: string;
}) {
  const subject = `Turno dado de baja por el docente: ${params.subjectName} (${params.startTime}–${params.endTime}) — AulaSync`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; padding: 24px;">
      <p style="font-weight: 700; color: #1E3A8A; font-size: 15px; margin: 0 0 16px;">AulaSync</p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Tu reserva fue eliminada por el docente</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
        Hola ${escapeHtml(params.studentName)}, te informamos que el docente quitó tu reserva del siguiente horario (sin generar ningún cargo en tu cuenta):
      </p>
      <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 10px; padding: 14px 16px; margin: 0 0 18px; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0;"><strong>Fecha:</strong> ${escapeHtml(params.slotDateLabel)}</p>
        <p style="margin: 4px 0 0;"><strong>Horario:</strong> ${escapeHtml(params.startTime)} a ${escapeHtml(params.endTime)}</p>
        <p style="margin: 4px 0 0;"><strong>Materia:</strong> ${escapeHtml(params.subjectName)}</p>
      </div>
      <div style="margin: 18px 0 24px;">
        <a href="${escapeHtml(params.scheduleUrl)}" style="display: inline-block; background: #1E3A8A; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 8px;">
          Ver horarios disponibles
        </a>
      </div>
    </div>
  `.trim();

  const text = [
    `Hola ${params.studentName},`,
    `El docente eliminó tu reserva del siguiente turno (sin generar cargos):`,
    `Fecha: ${params.slotDateLabel} · ${params.startTime} a ${params.endTime}`,
    `Materia: ${params.subjectName}`,
    `Consultá otros horarios en: ${params.scheduleUrl}`,
  ].join("\n");

  return { subject, html, text };
}
