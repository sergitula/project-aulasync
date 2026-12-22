"use client";

import { startTransition, useActionState, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { LuBell, LuHistory, LuInfo, LuMail, LuSettings } from "react-icons/lu";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { FieldError } from "@/components/field-error";
import { ToggleChip } from "@/components/toggle-chip";
import type { Database } from "@/types/database.types";
import { formatDurationMinutes } from "@/lib/date-utils";
import { withActionToast } from "@/lib/use-action-toast";
import {
  inputBorderClass,
  validateEmailOptional,
  validateIntegerRange,
  validateShortText,
} from "@/lib/validations/forms";
import {
  clearNotificationLogsByAdmin,
  triggerPendingConfirmationsByAdmin,
  updateAppSettings,
  updateReminderSettingsByAdmin,
  type ScheduleActionState,
} from "@/app/admin/horarios/actions";
import {
  triggerTeacherRemindersNowAction,
  updateAdminManualNotificationPrefsAction,
  updateTeacherNotificationSettingsAction,
  type ConfigActionState,
} from "./actions";

type SettingsRow = Database["public"]["Tables"]["app_settings"]["Row"];
type NotificationLogRow =
  Database["public"]["Tables"]["notification_logs"]["Row"];

function formatDurationClean(minutes: number): string {
  const safe = Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 0;
  return formatDurationMinutes(safe);
}

function getNotificationTypeMeta(type: string): {
  recipient: "teacher" | "student";
  category:
    | "reminders"
    | "suspensions"
    | "booking_changes"
    | "manual_admin"
    | "ledger"
    | "other";
  label: string;
} {
  switch (type) {
    case "teacher_booking_change":
      return {
        recipient: "teacher",
        category: "booking_changes",
        label: "Cambio / cancelación de turno",
      };
    case "teacher_class_reminder":
      return {
        recipient: "teacher",
        category: "reminders",
        label: "Recordatorio previo docente",
      };
    case "confirmation_reminder":
      return {
        recipient: "student",
        category: "reminders",
        label: "Recordatorio de confirmación",
      };
    case "slot_suspended":
      return {
        recipient: "student",
        category: "suspensions",
        label: "Suspensión de turno",
      };
    case "admin_added_booking":
      return {
        recipient: "student",
        category: "manual_admin",
        label: "Inscripción manual",
      };
    case "admin_removed_booking":
      return {
        recipient: "student",
        category: "manual_admin",
        label: "Baja manual de turno",
      };
    case "ledger_voided":
      return {
        recipient: "student",
        category: "ledger",
        label: "Ajuste en cuenta corriente",
      };
    default:
      return {
        recipient: type.startsWith("teacher_") ? "teacher" : "student",
        category: "other",
        label: type,
      };
  }
}

export function ConfigAdminClient({
  settings,
  notificationLogs,
  hasEmailProvider,
  cronHealth,
  lastCronRelative,
}: {
  settings: SettingsRow;
  notificationLogs: NotificationLogRow[];
  hasEmailProvider: boolean;
  cronHealth: "active" | "delayed" | "never";
  lastCronRelative: string | null;
}) {
  const [cronTooltipOpen, setCronTooltipOpen] = useState(false);
  const [tab, setTab] = useState<
    "students" | "teacher" | "general" | "history"
  >("students");
  const [histRecipient, setHistRecipient] = useState<
    "all" | "student" | "teacher"
  >("all");
  const [histCategory, setHistCategory] = useState<string>("all");
  const [histStatus, setHistStatus] = useState<"all" | "sent" | "error">("all");
  const [histQuery, setHistQuery] = useState("");

  const filteredLogs = useMemo(() => {
    const q = histQuery.trim().toLowerCase();
    return notificationLogs.filter((log) => {
      const meta = getNotificationTypeMeta(log.notification_type);
      if (histRecipient !== "all" && meta.recipient !== histRecipient) {
        return false;
      }
      if (histCategory !== "all" && meta.category !== histCategory) {
        return false;
      }
      if (histStatus === "sent" && log.status !== "sent") return false;
      if (histStatus === "error" && log.status === "sent") return false;
      if (q) {
        const hay = `${log.recipient_email} ${log.subject} ${meta.label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notificationLogs, histRecipient, histCategory, histStatus, histQuery]);

  // Notificaciones a alumnos
  const [, remSettingsAction, isSavingRem] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(updateReminderSettingsByAdmin, {
      successTitle: "Preferencias guardadas",
      errorTitle: "Error al guardar",
    }),
    {}
  );
  const [, triggerRemAction, isTriggeringRem] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(triggerPendingConfirmationsByAdmin, {
      successTitle: "Recordatorios procesados",
      errorTitle: "Error al enviar",
    }),
    {}
  );
  const [, manualPrefsAction, isSavingManualPrefs] = useActionState<
    ConfigActionState,
    FormData
  >(
    withActionToast(updateAdminManualNotificationPrefsAction, {
      successTitle: "Avisos manuales actualizados",
      errorTitle: "Error al guardar",
    }),
    {}
  );
  const [remMode, setRemMode] = useState<"automatic" | "manual">(
    settings.reminder_dispatch_mode === "manual" ? "manual" : "automatic"
  );
  const [remLeadMinutes, setRemLeadMinutes] = useState<number>(
    settings.confirmation_lead_minutes
  );
  const remSettingsForm = useForm<{
    reminder_dispatch_mode: "automatic" | "manual";
    confirmation_lead_minutes: string;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      reminder_dispatch_mode:
        settings.reminder_dispatch_mode === "manual" ? "manual" : "automatic",
      confirmation_lead_minutes: String(settings.confirmation_lead_minutes),
    },
  });
  const [customSendMinutes, setCustomSendMinutes] = useState<number>(240);
  const [confirmBulkReminder, setConfirmBulkReminder] = useState<
    | { mode: "configured" }
    | { mode: "custom"; minutes: number }
    | null
  >(null);
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);

  // Notificaciones al docente
  const [, teacherNotifAction, isSavingTeacherNotif] = useActionState<
    ConfigActionState,
    FormData
  >(
    withActionToast(updateTeacherNotificationSettingsAction, {
      successTitle: "Notificaciones docentes guardadas",
      errorTitle: "Error al guardar",
    }),
    {}
  );
  const [, teacherTriggerAction, isTriggeringTeacher] = useActionState<
    ConfigActionState,
    FormData
  >(
    withActionToast(triggerTeacherRemindersNowAction, {
      successTitle: "Recordatorios docentes procesados",
      errorTitle: "Error al enviar",
    }),
    {}
  );
  const [teacherReminderEnabled, setTeacherReminderEnabled] = useState<boolean>(
    settings.teacher_reminder_enabled
  );
  const [teacherLeadMinutes, setTeacherLeadMinutes] = useState<number>(
    settings.teacher_reminder_lead_minutes
  );

  const teacherForm = useForm<{
    teacher_notification_email: string;
    teacher_notify_on_booking_changes: boolean;
    teacher_reminder_enabled: boolean;
    teacher_reminder_lead_minutes: number;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      teacher_notification_email: settings.teacher_notification_email ?? "",
      teacher_notify_on_booking_changes:
        settings.teacher_notify_on_booking_changes,
      teacher_reminder_enabled: settings.teacher_reminder_enabled,
      teacher_reminder_lead_minutes: settings.teacher_reminder_lead_minutes,
    },
  });

  // Configuración general
  const [, settingsAction, isSavingSettings] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(updateAppSettings, {
      successTitle: "Configuración global guardada",
      errorTitle: "Error al guardar",
    }),
    {}
  );
  const [globalMode, setGlobalMode] = useState<"strict" | "mixed">(
    settings.default_capacity_mode === "mixed" ? "mixed" : "strict"
  );
  const [globalLeadMinutes, setGlobalLeadMinutes] = useState<number>(
    settings.confirmation_lead_minutes
  );
  const globalForm = useForm<{
    default_capacity_mode: "strict" | "mixed";
    default_mixed_capacity: string;
    confirmation_lead_minutes: string;
    currency: string;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      default_capacity_mode:
        settings.default_capacity_mode === "mixed" ? "mixed" : "strict",
      default_mixed_capacity: String(settings.default_mixed_capacity),
      confirmation_lead_minutes: String(settings.confirmation_lead_minutes),
      currency: settings.currency,
    },
  });

  const tabBtn = (
    id: "students" | "teacher" | "general" | "history",
    label: string,
    mobileLabel: string,
    Icon: typeof LuMail
  ) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={
        tab === id
          ? "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-medium text-white md:gap-2 md:px-4 md:text-sm"
          : "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 md:gap-2 md:px-4 md:text-sm"
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="md:hidden">{mobileLabel}</span>
      <span className="hidden md:inline">{label}</span>
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
        {tabBtn("students", "Notificaciones a alumnos", "Alumnos", LuMail)}
        {tabBtn("teacher", "Notificaciones al docente", "Docente", LuBell)}
        {tabBtn("general", "Configuración global", "Global", LuSettings)}
        {tabBtn(
          "history",
          `Historial de notificaciones (${notificationLogs.length})`,
          `Historial (${notificationLogs.length})`,
          LuHistory
        )}
      </div>

      {/* TAB 1: NOTIFICACIONES A ALUMNOS */}
      {tab === "students" ? (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900">
                  Recordatorios de asistencia para alumnos
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Cada alumno recibe un correo unificado por sesión con botones
                  directos para confirmar asistencia o avisar que no puede ir.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                <span
                  className={
                    settings.reminder_dispatch_mode === "manual"
                      ? "inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-500/12 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:text-amber-300"
                      : "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-[#6EE7B7]/35 dark:text-[#6EE7B7]"
                  }
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      settings.reminder_dispatch_mode === "manual"
                        ? "bg-amber-500 dark:bg-amber-400"
                        : "bg-emerald-500 dark:bg-[#6EE7B7]"
                    }`}
                  />
                  {settings.reminder_dispatch_mode === "manual"
                    ? "Modo Manual"
                    : "Modo Automático"}
                </span>

                {/* Indicador vivo del servicio automático con tooltip explicativo */}
                <div className="group relative">
                  <button
                    type="button"
                    onClick={() => setCronTooltipOpen((v) => !v)}
                    onBlur={() => setCronTooltipOpen(false)}
                    aria-expanded={cronTooltipOpen}
                    className={
                      cronHealth === "active"
                        ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-500/15 dark:border-[#6EE7B7]/30 dark:text-[#6EE7B7]"
                        : cronHealth === "delayed"
                          ? "inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-500/15 dark:border-amber-400/35 dark:text-amber-300"
                          : "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
                    }
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        cronHealth === "active"
                          ? "bg-emerald-500 dark:bg-[#6EE7B7]"
                          : cronHealth === "delayed"
                            ? "bg-amber-500 dark:bg-amber-400"
                            : "bg-slate-400"
                      }`}
                    />
                    <span>
                      {cronHealth === "active"
                        ? "Envío automático activo"
                        : cronHealth === "delayed"
                          ? "Sin chequeo reciente"
                          : "Servicio pendiente"}
                    </span>
                    <LuInfo className="h-3.5 w-3.5 opacity-75" />
                  </button>

                  <div
                    role="tooltip"
                    className={`pointer-events-none absolute right-0 z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600 shadow-lg transition-opacity sm:w-80 ${
                      cronTooltipOpen
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    <p className="font-semibold text-slate-900">
                      ¿Qué es el servicio automático?
                    </p>
                    <p className="mt-1">
                      Revisa tus clases cada 10 minutos en segundo plano y envía
                      los recordatorios configurados aunque no tengas la página
                      abierta.
                    </p>
                    <p className="mt-1.5 font-medium text-[#0F766E]">
                      {lastCronRelative
                        ? `Último chequeo registrado: ${lastCronRelative}.`
                        : "Todavía no registró su primera ejecución automática."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {!hasEmailProvider ? (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                El servicio de correo aún no está configurado en el servidor.
                Los envíos quedarán en pausa hasta agregar las credenciales de
                correo.
              </div>
            ) : null}

            <form
              noValidate
              onSubmit={remSettingsForm.handleSubmit((vals) => {
                const fd = new FormData();
                fd.set("reminder_dispatch_mode", vals.reminder_dispatch_mode);
                const safeMinutes =
                  vals.reminder_dispatch_mode === "manual"
                    ? settings.confirmation_lead_minutes
                    : Number(vals.confirmation_lead_minutes);
                fd.set("confirmation_lead_minutes", String(safeMinutes));
                startTransition(() => remSettingsAction(fd));
              })}
              className="mt-5 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Modalidad de envío
                </label>
                <select
                  {...remSettingsForm.register("reminder_dispatch_mode", {
                    onChange: (e) => {
                      const nextMode =
                        e.target.value === "manual" ? "manual" : "automatic";
                      setRemMode(nextMode);
                      if (nextMode === "manual") {
                        remSettingsForm.clearErrors("confirmation_lead_minutes");
                      }
                    },
                  })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="automatic">Automático</option>
                  <option value="manual">Manual</option>
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  {remMode === "manual"
                    ? "Solo se envían cuando presionás el botón de envío."
                    : "Se envían solos según la antelación elegida."}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Antelación de aviso
                </label>
                <div className="relative mt-1">
                  {remMode === "manual" ? (
                    <input
                      key="rem-lead-disabled"
                      type="number"
                      disabled
                      readOnly
                      value={remLeadMinutes}
                      className="w-full cursor-not-allowed rounded-lg border border-slate-300 bg-white py-2 pr-12 pl-3 text-sm text-slate-900 opacity-55"
                    />
                  ) : (
                    <input
                      key="rem-lead-enabled"
                      type="number"
                      {...remSettingsForm.register("confirmation_lead_minutes", {
                        validate: (v) =>
                          validateIntegerRange(v, 15, 1440, "La antelación"),
                        onChange: (e) =>
                          setRemLeadMinutes(Number(e.target.value)),
                      })}
                      className={`w-full rounded-lg border bg-white py-2 pr-12 pl-3 text-sm text-slate-900 ${inputBorderClass(
                        Boolean(
                          remSettingsForm.formState.errors
                            .confirmation_lead_minutes
                        )
                      )}`}
                    />
                  )}
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
                    min
                  </span>
                </div>
                {remMode === "manual" ? (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Solo aplica en modo Automático.
                  </p>
                ) : (
                  <>
                    <FieldError
                      message={
                        remSettingsForm.formState.errors
                          .confirmation_lead_minutes?.message
                      }
                    />
                    {!remSettingsForm.formState.errors
                      .confirmation_lead_minutes ? (
                      <p className="mt-1 text-[11px] font-medium text-[#0F766E]">
                        = {formatDurationClean(remLeadMinutes)} antes de la clase
                      </p>
                    ) : null}
                  </>
                )}
              </div>

              <div className="flex items-start sm:pt-5">
                <button
                  type="submit"
                  disabled={isSavingRem}
                  className="w-full rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                >
                  {isSavingRem ? "Guardando..." : "Guardar preferencias"}
                </button>
              </div>
            </form>

            {/* Avisos opcionales por inscripciones o bajas manuales del docente */}
            <form
              action={manualPrefsAction}
              className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Avisos por inscripciones o bajas manuales del docente
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Por defecto ambas opciones están{" "}
                  <strong>desactivadas</strong>. Activá una o ambas si querés
                  que el alumno reciba un correo cuando lo inscribís o lo quitás
                  manualmente de un turno en la Agenda.
                </p>
              </div>

              <ToggleChip
                variant="card"
                name="notify_student_on_admin_add"
                defaultChecked={settings.notify_student_on_admin_add}
              >
                <strong className="font-semibold">
                  Notificar al alumno al inscribirlo manualmente a un turno
                </strong>
              </ToggleChip>

              <ToggleChip
                variant="card"
                name="notify_student_on_admin_remove"
                defaultChecked={settings.notify_student_on_admin_remove}
              >
                <strong className="font-semibold">
                  Notificar al alumno al quitarlo / eliminar su reserva de un
                  turno
                </strong>
              </ToggleChip>

              <button
                type="submit"
                disabled={isSavingManualPrefs}
                className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172554] disabled:opacity-60"
              >
                {isSavingManualPrefs
                  ? "Guardando..."
                  : "Guardar avisos por acciones manuales"}
              </button>
            </form>

            {/* Envíos manuales con confirmación */}
            <div className="mt-6 space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Envío manual de recordatorios
              </h3>
              <div className="flex flex-wrap items-end gap-3">
                <button
                  type="button"
                  disabled={isTriggeringRem}
                  onClick={() => setConfirmBulkReminder({ mode: "configured" })}
                  className="rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D5F59] disabled:opacity-60"
                >
                  Enviar ventana actual ·{" "}
                  {formatDurationClean(settings.confirmation_lead_minutes)}
                </button>

                <div className="flex flex-wrap items-end gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">
                      Rango personalizado
                    </label>
                    <div className="relative mt-1 w-28">
                      <input
                        type="number"
                        min={15}
                        max={4320}
                        value={customSendMinutes}
                        onChange={(e) =>
                          setCustomSendMinutes(Number(e.target.value))
                        }
                        className="w-full rounded-lg border border-slate-300 py-1.5 pr-10 pl-2.5 text-xs text-slate-900"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] font-medium text-slate-400">
                        min
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isTriggeringRem}
                    onClick={() =>
                      setConfirmBulkReminder({
                        mode: "custom",
                        minutes: customSendMinutes,
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Enviar próximas {formatDurationClean(customSendMinutes)}
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 2: NOTIFICACIONES AL DOCENTE */}
      {tab === "teacher" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Avisos y recordatorios para el docente
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Recibí alertas inmediatas cuando un alumno reserve o cancele un
            turno, destacadas como <strong>URGENTE · HOY</strong> si afectan el
            mismo día o las próximas 12 horas, y un recordatorio previo antes de
            cada clase.
          </p>

          <form
            noValidate
            onSubmit={teacherForm.handleSubmit((vals) => {
              const fd = new FormData();
              fd.set("teacher_notification_email", vals.teacher_notification_email);
              if (vals.teacher_notify_on_booking_changes) {
                fd.set("teacher_notify_on_booking_changes", "on");
              }
              if (vals.teacher_reminder_enabled) {
                fd.set("teacher_reminder_enabled", "on");
              }
              fd.set(
                "teacher_reminder_lead_minutes",
                String(
                  vals.teacher_reminder_enabled
                    ? vals.teacher_reminder_lead_minutes
                    : settings.teacher_reminder_lead_minutes
                )
              );
              startTransition(() => teacherNotifAction(fd));
            })}
            className="mt-5 space-y-5"
          >
            <div className="max-w-md">
              <label className="block text-xs font-medium text-slate-700">
                Correo destino del docente
              </label>
              <input
                type="email"
                placeholder="Ej. franck3914@gmail.com"
                {...teacherForm.register("teacher_notification_email", {
                  validate: (v) => validateEmailOptional(v),
                })}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                  Boolean(teacherForm.formState.errors.teacher_notification_email)
                )}`}
              />
              <FieldError
                message={
                  teacherForm.formState.errors.teacher_notification_email?.message
                }
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Todos los avisos docentes se enviarán exclusivamente a esta
                casilla.
              </p>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <ToggleChip
                variant="card"
                {...teacherForm.register("teacher_notify_on_booking_changes")}
                labelClassName="text-sm"
              >
                <strong className="block font-semibold">
                  Aviso instantáneo ante reservas o cancelaciones
                </strong>
                <span className="text-xs text-slate-600">
                  Envía un correo inmediato cada vez que un alumno reserva,
                  cancela desde Mis clases o rechaza desde el enlace de
                  confirmación (confirmado o no).
                </span>
              </ToggleChip>

              <ToggleChip
                variant="card"
                {...teacherForm.register("teacher_reminder_enabled", {
                  onChange: (e) => {
                    const checked = Boolean(e.target.checked);
                    setTeacherReminderEnabled(checked);
                    if (!checked) {
                      teacherForm.clearErrors("teacher_reminder_lead_minutes");
                    }
                  },
                })}
                labelClassName="text-sm"
              >
                <strong className="block font-semibold">
                  Recordatorio previo antes de iniciar cada clase
                </strong>
                <span className="text-xs text-slate-600">
                  Te avisa por correo antes del inicio de cada clase con el
                  alumno, materia, modalidad y estado de confirmación.
                </span>
              </ToggleChip>

              <div className="pl-2 sm:pl-6">
                <label className="block text-xs font-medium text-slate-700">
                  Antelación del recordatorio docente
                </label>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <div className="relative w-28">
                    {!teacherReminderEnabled ? (
                      <input
                        key="teacher-lead-disabled"
                        type="number"
                        disabled
                        readOnly
                        value={teacherLeadMinutes}
                        className="w-full cursor-not-allowed rounded-lg border border-slate-300 bg-white py-1.5 pr-10 pl-3 text-sm text-slate-900 opacity-55"
                      />
                    ) : (
                      <input
                        key="teacher-lead-enabled"
                        type="number"
                        {...teacherForm.register(
                          "teacher_reminder_lead_minutes",
                          {
                            valueAsNumber: true,
                            onChange: (e) =>
                              setTeacherLeadMinutes(Number(e.target.value)),
                            validate: (v) =>
                              validateIntegerRange(
                                v,
                                5,
                                1440,
                                "La antelación"
                              ),
                          }
                        )}
                        className={`w-full rounded-lg border bg-white py-1.5 pr-10 pl-3 text-sm text-slate-900 ${inputBorderClass(
                          Boolean(
                            teacherForm.formState.errors
                              .teacher_reminder_lead_minutes
                          )
                        )}`}
                      />
                    )}
                    <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs font-medium text-slate-400">
                      min
                    </span>
                  </div>
                  {[15, 30, 60, 120].map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={!teacherReminderEnabled}
                      onClick={() => {
                        setTeacherLeadMinutes(m);
                        teacherForm.setValue(
                          "teacher_reminder_lead_minutes",
                          m,
                          {
                            shouldValidate: true,
                          }
                        );
                      }}
                      className={
                        teacherLeadMinutes === m && teacherReminderEnabled
                          ? "rounded-md bg-[#1E3A8A] px-2.5 py-1 text-xs font-semibold text-white"
                          : "rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                      }
                    >
                      {formatDurationMinutes(m)}
                    </button>
                  ))}
                </div>
                {!teacherReminderEnabled ? (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Activá el recordatorio previo para configurar con cuánta
                    antelación recibirlo.
                  </p>
                ) : (
                  <>
                    <FieldError
                      message={
                        teacherForm.formState.errors
                          .teacher_reminder_lead_minutes?.message
                      }
                    />
                    {!teacherForm.formState.errors
                      .teacher_reminder_lead_minutes ? (
                      <p className="mt-1 text-[11px] font-medium text-[#0F766E]">
                        = {formatDurationClean(teacherLeadMinutes)} antes de
                        empezar la clase
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isSavingTeacherNotif}
                className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
              >
                {isSavingTeacherNotif
                  ? "Guardando..."
                  : "Guardar notificaciones del docente"}
              </button>
            </div>
          </form>

          <form
            action={teacherTriggerAction}
            className="mt-5 border-t border-slate-200 pt-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                ¿Querés probar el envío de recordatorios docentes para tus
                clases inminentes ahora?
              </p>
              <button
                type="submit"
                disabled={isTriggeringTeacher}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {isTriggeringTeacher
                  ? "Verificando..."
                  : "Enviar recordatorios al docente ahora"}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* TAB 3: CONFIGURACIÓN GLOBAL */}
      {tab === "general" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Configuración global de cupos y preferencias
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Define la modalidad por defecto para todas las franjas que no tengan
            una configuración individual.
          </p>

          <form
            noValidate
            onSubmit={globalForm.handleSubmit((vals) => {
              const fd = new FormData();
              fd.set("default_capacity_mode", vals.default_capacity_mode);
              const rawCap = Number(vals.default_mixed_capacity);
              const safeCap =
                vals.default_capacity_mode === "strict"
                  ? Number.isInteger(rawCap) && rawCap >= 1 && rawCap <= 20
                    ? rawCap
                    : 1
                  : rawCap;
              fd.set("default_mixed_capacity", String(safeCap));
              fd.set(
                "confirmation_lead_minutes",
                String(vals.confirmation_lead_minutes)
              );
              fd.set("currency", vals.currency);
              fd.set("timezone", settings.timezone);
              startTransition(() => settingsAction(fd));
            })}
            className="mt-5 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Modalidad global
                </label>
                <select
                  {...globalForm.register("default_capacity_mode", {
                    onChange: (e) => {
                      const nextMode =
                        e.target.value === "mixed" ? "mixed" : "strict";
                      setGlobalMode(nextMode);
                      if (nextMode === "strict") {
                        globalForm.clearErrors("default_mixed_capacity");
                      } else {
                        const cur = Number(
                          globalForm.getValues("default_mixed_capacity")
                        );
                        if (!Number.isFinite(cur) || cur < 2) {
                          globalForm.setValue("default_mixed_capacity", "2", {
                            shouldValidate: true,
                          });
                        }
                      }
                    },
                  })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="strict">Estricta</option>
                  <option value="mixed">Mixta</option>
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  {globalMode === "strict"
                    ? "1 alumno por turno o mismo grupo y tema."
                    : "Permite varios alumnos simultáneos."}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  {globalMode === "strict"
                    ? "Cupo en modo Estricto"
                    : "Cupo mixto por defecto"}
                </label>
                {globalMode === "strict" ? (
                  <input
                    key="strict-cap"
                    type="number"
                    disabled
                    value={1}
                    readOnly
                    className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 opacity-60"
                  />
                ) : (
                  <input
                    key="mixed-cap"
                    type="number"
                    {...globalForm.register("default_mixed_capacity", {
                      validate: (v) =>
                        validateIntegerRange(v, 2, 20, "El cupo mixto"),
                    })}
                    className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                      Boolean(globalForm.formState.errors.default_mixed_capacity)
                    )}`}
                  />
                )}
                {globalMode === "strict" ? (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Fijo en 1 alumno. Cambiá a Mixta para configurar de 2 a 20.
                  </p>
                ) : (
                  <FieldError
                    message={
                      globalForm.formState.errors.default_mixed_capacity
                        ?.message
                    }
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Antelación de aviso al alumno
                </label>
                <div className="relative mt-1">
                  <input
                    type="number"
                    {...globalForm.register("confirmation_lead_minutes", {
                      validate: (v) =>
                        validateIntegerRange(v, 15, 1440, "La antelación"),
                      onChange: (e) =>
                        setGlobalLeadMinutes(Number(e.target.value)),
                    })}
                    className={`w-full rounded-lg border py-2 pr-12 pl-3 text-sm text-slate-900 ${inputBorderClass(
                      Boolean(
                        globalForm.formState.errors.confirmation_lead_minutes
                      )
                    )}`}
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
                    min
                  </span>
                </div>
                <FieldError
                  message={
                    globalForm.formState.errors.confirmation_lead_minutes
                      ?.message
                  }
                />
                {!globalForm.formState.errors.confirmation_lead_minutes ? (
                  <p className="mt-1 text-[11px] font-medium text-[#0F766E]">
                    = {formatDurationClean(globalLeadMinutes)} antes de la clase
                  </p>
                ) : null}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Moneda
                </label>
                <input
                  type="text"
                  {...globalForm.register("currency", {
                    validate: (v) =>
                      validateShortText(v, 2, 10, "La moneda"),
                  })}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(globalForm.formState.errors.currency)
                  )}`}
                />
                <FieldError
                  message={globalForm.formState.errors.currency?.message}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingSettings}
              className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
            >
              {isSavingSettings ? "Guardando..." : "Guardar configuración"}
            </button>
          </form>
        </section>
      ) : null}

      {/* TAB 4: HISTORIAL UNIFICADO DE NOTIFICACIONES */}
      {tab === "history" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Historial de notificaciones ({filteredLogs.length} de{" "}
                {notificationLogs.length})
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Reúne los últimos 100 correos enviados tanto a alumnos como al
                docente.
              </p>
            </div>
            {notificationLogs.length > 0 ? (
              <button
                type="button"
                onClick={() => setConfirmClearLogs(true)}
                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                Limpiar historial
              </button>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "student", label: "Alumnos" },
                  { id: "teacher", label: "Docente" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHistRecipient(opt.id)}
                  className={
                    histRecipient === opt.id
                      ? "rounded-md bg-[#1E3A8A] px-2.5 py-1 font-semibold text-white"
                      : "rounded-md px-2.5 py-1 font-medium text-slate-600 hover:text-slate-900"
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              value={histCategory}
              onChange={(e) => setHistCategory(e.target.value)}
              aria-label="Filtrar por tipo de notificación"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="all">Todos los tipos</option>
              <option value="reminders">Recordatorios</option>
              <option value="suspensions">Suspensiones</option>
              <option value="booking_changes">Cambios / cancelaciones</option>
              <option value="manual_admin">Inscripción / baja manual</option>
              <option value="ledger">Cuenta corriente</option>
            </select>

            <select
              value={histStatus}
              onChange={(e) =>
                setHistStatus(e.target.value as "all" | "sent" | "error")
              }
              aria-label="Filtrar por estado"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="all">Todos los estados</option>
              <option value="sent">Enviados</option>
              <option value="error">Con error / omitidos</option>
            </select>

            <input
              type="search"
              value={histQuery}
              onChange={(e) => setHistQuery(e.target.value)}
              placeholder="Buscar por correo o asunto..."
              className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
            />
          </div>

          {filteredLogs.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-500">
              {notificationLogs.length === 0
                ? "Todavía no hay correos registrados en el historial."
                : "No hay notificaciones que coincidan con esos filtros."}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 text-xs">
              {filteredLogs.map((log) => {
                const meta = getNotificationTypeMeta(log.notification_type);
                return (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={
                            meta.recipient === "teacher"
                              ? "rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300"
                              : "rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300"
                          }
                        >
                          {meta.recipient === "teacher" ? "Docente" : "Alumno"}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {meta.label}
                        </span>
                        <p className="truncate font-medium text-slate-900">
                          {log.subject}
                        </p>
                      </div>
                      <p className="text-slate-500">
                        Para: {log.recipient_email} ·{" "}
                        {new Date(log.created_at).toLocaleString("es-AR")}
                        {log.error_message ? ` · Error: ${log.error_message}` : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-semibold ${
                        log.status === "sent"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-[#6EE7B7]"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {log.status === "sent" ? "Enviado" : log.status}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}

      <ConfirmModal
        open={confirmClearLogs}
        title="¿Limpiar historial de correos?"
        description="Se eliminarán los registros visuales del historial de notificaciones enviadas."
        confirmLabel="Sí, limpiar historial"
        variant="danger"
        onCancel={() => setConfirmClearLogs(false)}
        formAction={async () => {
          await clearNotificationLogsByAdmin();
          setConfirmClearLogs(false);
          toast.success("Historial de notificaciones limpiado");
        }}
      />

      <ConfirmModal
        open={Boolean(confirmBulkReminder)}
        title="¿Enviar correos de recordatorio ahora?"
        description={
          confirmBulkReminder?.mode === "custom"
            ? `Se enviarán correos reales de confirmación a todos los alumnos con clases en las próximas ${formatDurationClean(
                confirmBulkReminder.minutes
              )} que aún no hayan sido notificados.`
            : `Se enviarán correos reales de confirmación a los alumnos con clases dentro de la ventana configurada de ${formatDurationClean(
                settings.confirmation_lead_minutes
              )}.`
        }
        confirmLabel="Sí, enviar correos"
        variant="primary"
        isPending={isTriggeringRem}
        onCancel={() => setConfirmBulkReminder(null)}
        formAction={(fd) => {
          setConfirmBulkReminder(null);
          triggerRemAction(fd);
        }}
      >
        {confirmBulkReminder?.mode === "custom" ? (
          <input
            type="hidden"
            name="override_lead_minutes"
            value={confirmBulkReminder.minutes}
          />
        ) : null}
      </ConfirmModal>
    </div>
  );
}
