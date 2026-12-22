"use client";

import { startTransition, useActionState, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
  LuBell,
  LuHistory,
  LuInfo,
  LuMail,
  LuPlus,
  LuSettings,
  LuShieldAlert,
  LuTrash2,
  LuX,
} from "react-icons/lu";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { CountBadge } from "@/components/count-badge";
import { FieldError } from "@/components/field-error";
import { ToggleChip } from "@/components/toggle-chip";
import type { Database } from "@/types/database.types";
import { formatDurationMinutes } from "@/lib/date-utils";
import { formatDateTime24h, formatDateTimeFull24h } from "@/lib/format-utils";
import { withActionToast } from "@/lib/use-action-toast";
import {
  inputBorderClass,
  validateEmailOptional,
  validateIntegerRange,
} from "@/lib/validations/forms";
import {
  clearNotificationLogsByAdmin,
  triggerPendingConfirmationsByAdmin,
  updateAppSettings,
  type ScheduleActionState,
} from "@/app/admin/horarios/actions";
import {
  addMaintenanceAllowedEmailAction,
  removeMaintenanceAllowedEmailAction,
  triggerTeacherRemindersNowAction,
  updateSiteOperationalSettingsAction,
  updateStudentNotificationSettingsAction,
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
  maintenanceAllowedEmails,
  studentEmailCandidates,
}: {
  settings: SettingsRow;
  notificationLogs: NotificationLogRow[];
  hasEmailProvider: boolean;
  cronHealth: "active" | "delayed" | "never";
  lastCronRelative: string | null;
  maintenanceAllowedEmails: string[];
  studentEmailCandidates: Array<{ id: string; name: string; email: string }>;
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

  // Notificaciones a alumnos (unificado: modalidad + antelación + avisos manuales)
  const [, studentNotifAction, isSavingStudentNotif] = useActionState<
    ConfigActionState,
    FormData
  >(
    withActionToast(updateStudentNotificationSettingsAction, {
      successTitle: "Cambios guardados",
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
  const [remMode, setRemMode] = useState<"automatic" | "manual">(
    settings.reminder_dispatch_mode === "manual" ? "manual" : "automatic"
  );
  const [remLeadMinutes, setRemLeadMinutes] = useState<number>(
    settings.confirmation_lead_minutes
  );
  const remSettingsForm = useForm<{
    reminder_dispatch_mode: "automatic" | "manual";
    confirmation_lead_minutes: string;
    notify_student_on_admin_add: boolean;
    notify_student_on_admin_remove: boolean;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      reminder_dispatch_mode:
        settings.reminder_dispatch_mode === "manual" ? "manual" : "automatic",
      confirmation_lead_minutes: String(settings.confirmation_lead_minutes),
      notify_student_on_admin_add: settings.notify_student_on_admin_add,
      notify_student_on_admin_remove: settings.notify_student_on_admin_remove,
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
  const globalForm = useForm<{
    default_capacity_mode: "strict" | "mixed";
    default_mixed_capacity: string;
    currency: string;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      default_capacity_mode:
        settings.default_capacity_mode === "mixed" ? "mixed" : "strict",
      default_mixed_capacity: String(settings.default_mixed_capacity),
      currency: settings.currency || "ARS",
    },
  });

  // Estado operativo de la plataforma (reservas online, receso, mantenimiento)
  const [, operationalAction, isSavingOperational] = useActionState<
    ConfigActionState,
    FormData
  >(
    withActionToast(updateSiteOperationalSettingsAction, {
      successTitle: "Estado del sitio actualizado",
      errorTitle: "No se pudo guardar",
    }),
    {}
  );
  const [, addAllowEmailAction, isAddingAllowEmail] = useActionState<
    ConfigActionState,
    FormData
  >(
    withActionToast(addMaintenanceAllowedEmailAction, {
      successTitle: "Correo autorizado",
      errorTitle: "No se pudo agregar",
    }),
    {}
  );
  const [studentBookingEnabled, setStudentBookingEnabled] = useState<boolean>(
    settings.student_booking_enabled ?? true
  );
  const [recessEnabled, setRecessEnabled] = useState<boolean>(
    settings.recess_enabled ?? false
  );
  const [recessReturnDate, setRecessReturnDate] = useState<string>(
    settings.recess_return_date ?? ""
  );
  const [recessMessage, setRecessMessage] = useState<string>(
    settings.recess_message ?? ""
  );
  const [maintenanceEnabled, setMaintenanceEnabled] = useState<boolean>(
    settings.maintenance_enabled ?? false
  );
  const [maintenanceMessage, setMaintenanceMessage] = useState<string>(
    settings.maintenance_message ?? ""
  );
  const [confirmEnableMaintenance, setConfirmEnableMaintenance] =
    useState(false);
  const [newTesterEmail, setNewTesterEmail] = useState("");
  const [selectedStudentEmail, setSelectedStudentEmail] = useState("");

  function buildOperationalFormData(): FormData {
    const fd = new FormData();
    if (studentBookingEnabled) fd.set("student_booking_enabled", "on");
    if (recessEnabled) fd.set("recess_enabled", "on");
    fd.set("recess_return_date", recessReturnDate);
    fd.set("recess_message", recessMessage);
    if (maintenanceEnabled) fd.set("maintenance_enabled", "on");
    fd.set("maintenance_message", maintenanceMessage);
    return fd;
  }

  const availableStudentCandidates = useMemo(() => {
    const allowedSet = new Set(
      maintenanceAllowedEmails.map((e) => e.toLowerCase())
    );
    return studentEmailCandidates.filter((c) => !allowedSet.has(c.email));
  }, [maintenanceAllowedEmails, studentEmailCandidates]);

  const tabBtn = (
    id: "students" | "teacher" | "general" | "history",
    label: string,
    Icon: typeof LuMail,
    badgeCount?: number
  ) => {
    const active = tab === id;
    return (
      <button
        type="button"
        onClick={() => setTab(id)}
        className={
          active
            ? "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white md:text-sm"
            : "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 md:text-sm"
        }
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{label}</span>
        {typeof badgeCount === "number" ? (
          <CountBadge count={badgeCount} active={active} />
        ) : null}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar inline-flex flex-nowrap gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 md:flex-wrap md:overflow-visible">
          {tabBtn("students", "Alumnos", LuMail)}
          {tabBtn("teacher", "Docente", LuBell)}
          {tabBtn("general", "Global", LuSettings)}
          {tabBtn("history", "Historial", LuHistory, notificationLogs.length)}
        </div>

        {/* Estado global del servicio automático (cubre Alumnos + Docente) */}
        <div className="group relative self-start md:shrink-0 md:self-auto">
          <button
            type="button"
            onClick={() => setCronTooltipOpen((v) => !v)}
            onBlur={() => setCronTooltipOpen(false)}
            aria-expanded={cronTooltipOpen}
            className={
              cronHealth === "active"
                ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-500/15 dark:border-[#6EE7B7]/30 dark:text-[#6EE7B7]"
                : cronHealth === "delayed"
                  ? "inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-500/15 dark:border-amber-400/35 dark:text-amber-300"
                  : "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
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
                ? "Servicio programado conectado"
                : cronHealth === "delayed"
                  ? "Sin chequeo reciente"
                  : "Servicio pendiente"}
            </span>
            <LuInfo className="h-3.5 w-3.5 opacity-75" />
          </button>

          <div
            role="tooltip"
            className={`pointer-events-none absolute left-0 z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600 shadow-lg transition-opacity md:right-0 md:left-auto sm:w-80 ${
              cronTooltipOpen
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100"
            }`}
          >
            <p className="font-semibold text-slate-900">
              Estado del servicio programado
            </p>
            <p className="mt-1">
              Revisa tus clases cada 10 minutos en segundo plano y dispara los
              avisos que estén habilitados en modo Automático.
            </p>
            <ul className="mt-2 space-y-0.5 text-[11px]">
              <li>
                · Alumnos:{" "}
                <strong className="text-slate-800">
                  {settings.reminder_dispatch_mode === "manual"
                    ? "Modo Manual (en pausa, solo envío a pedido)"
                    : "Automático activo"}
                </strong>
              </li>
              <li>
                · Docente:{" "}
                <strong className="text-slate-800">
                  {settings.teacher_reminder_enabled
                    ? "Recordatorio previo activo"
                    : "Desactivado"}
                </strong>
              </li>
            </ul>
            <p className="mt-2 font-medium text-[#0F766E]">
              {lastCronRelative
                ? `Último chequeo registrado: ${lastCronRelative}.`
                : "Todavía no registró su primera ejecución automática."}
            </p>
          </div>
        </div>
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

              <span
                className={
                  settings.reminder_dispatch_mode === "manual"
                    ? "inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-amber-300/60 bg-amber-500/12 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:text-amber-300"
                    : "inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-[#6EE7B7]/35 dark:text-[#6EE7B7]"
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
                  ? "Modo Manual · En espera"
                  : "Modo Automático"}
              </span>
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
                if (vals.reminder_dispatch_mode === "automatic") {
                  fd.set(
                    "confirmation_lead_minutes",
                    String(Number(vals.confirmation_lead_minutes))
                  );
                }
                if (vals.notify_student_on_admin_add) {
                  fd.set("notify_student_on_admin_add", "on");
                }
                if (vals.notify_student_on_admin_remove) {
                  fd.set("notify_student_on_admin_remove", "on");
                }
                startTransition(() => studentNotifAction(fd));
              })}
              className="mt-5 space-y-5"
            >
              <div
                className={`grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 ${
                  remMode === "automatic" ? "sm:grid-cols-2" : "grid-cols-1"
                }`}
              >
                <div className={remMode === "manual" ? "max-w-md" : ""}>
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
                          remSettingsForm.clearErrors(
                            "confirmation_lead_minutes"
                          );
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
                      ? "Solo se envían cuando presionás un botón en Envío manual."
                      : "Se envían solos según la antelación elegida."}
                  </p>
                </div>

                {remMode === "automatic" ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Antelación de aviso
                    </label>
                    <div className="relative mt-1">
                      <input
                        key="rem-lead-enabled"
                        type="number"
                        {...remSettingsForm.register(
                          "confirmation_lead_minutes",
                          {
                            validate: (v) =>
                              validateIntegerRange(
                                v,
                                15,
                                1440,
                                "La antelación"
                              ),
                            onChange: (e) =>
                              setRemLeadMinutes(Number(e.target.value)),
                          }
                        )}
                        className={`w-full rounded-lg border bg-white py-2 pr-12 pl-3 text-sm text-slate-900 ${inputBorderClass(
                          Boolean(
                            remSettingsForm.formState.errors
                              .confirmation_lead_minutes
                          )
                        )}`}
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
                        min
                      </span>
                    </div>
                    <FieldError
                      message={
                        remSettingsForm.formState.errors
                          .confirmation_lead_minutes?.message
                      }
                    />
                    {!remSettingsForm.formState.errors
                      .confirmation_lead_minutes ? (
                      <p className="mt-1 text-[11px] font-medium text-[#0F766E]">
                        = {formatDurationClean(remLeadMinutes)} antes de la
                        clase
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[15, 30, 60, 120].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setRemLeadMinutes(m);
                            remSettingsForm.setValue(
                              "confirmation_lead_minutes",
                              String(m),
                              { shouldValidate: true }
                            );
                          }}
                          className={
                            remLeadMinutes === m
                              ? "rounded-md bg-[#1E3A8A] px-2 py-0.5 text-[11px] font-semibold text-white"
                              : "rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100"
                          }
                        >
                          {formatDurationMinutes(m)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Avisos opcionales por inscripciones o bajas manuales del docente */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Avisos por inscripciones o bajas manuales del docente
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Por defecto ambas opciones están{" "}
                    <strong>desactivadas</strong>. Activá una o ambas si querés
                    que el alumno reciba un correo cuando lo inscribís o lo
                    quitás manualmente de un turno en la Agenda.
                  </p>
                </div>

                <ToggleChip
                  variant="card"
                  {...remSettingsForm.register("notify_student_on_admin_add")}
                >
                  <strong className="font-semibold">
                    Notificar al alumno al inscribirlo manualmente a un turno
                  </strong>
                </ToggleChip>

                <ToggleChip
                  variant="card"
                  {...remSettingsForm.register(
                    "notify_student_on_admin_remove"
                  )}
                >
                  <strong className="font-semibold">
                    Notificar al alumno al quitarlo / eliminar su reserva de un
                    turno
                  </strong>
                </ToggleChip>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isSavingStudentNotif}
                  className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                >
                  {isSavingStudentNotif ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </section>

          {/* Sección separada: Envíos manuales puntuales con 2 columnas y divisor */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Envío manual de recordatorios
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Elegí una de las dos opciones para disparar recordatorios en el
                acto, sin cambiar tus preferencias guardadas.
              </p>
            </div>

            <div className="mt-4 grid divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2 md:divide-x md:divide-y-0">
              <div className="flex flex-col justify-between gap-3 pb-4 md:pr-5 md:pb-0">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Ventana habitual
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Envía correos a las clases que inician dentro de las
                    próximas{" "}
                    <strong>
                      {formatDurationClean(settings.confirmation_lead_minutes)}
                    </strong>
                    .
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    disabled={isTriggeringRem}
                    onClick={() =>
                      setConfirmBulkReminder({ mode: "configured" })
                    }
                    className="rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D5F59] disabled:opacity-60"
                  >
                    Enviar ventana actual ·{" "}
                    {formatDurationClean(settings.confirmation_lead_minutes)}
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 pt-4 md:pt-0 md:pl-5">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Rango personalizado
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Definí una anticipación puntual para cubrir más o menos
                    horas en este envío.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-28">
                    <input
                      type="number"
                      min={15}
                      max={4320}
                      aria-label="Minutos de rango personalizado"
                      value={customSendMinutes}
                      onChange={(e) =>
                        setCustomSendMinutes(Number(e.target.value))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-10 pl-2.5 text-xs text-slate-900"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] font-medium text-slate-400">
                      min
                    </span>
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
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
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
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Avisos y recordatorios para el docente
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Recibí alertas inmediatas cuando un alumno reserve o cancele un
              turno, destacadas como urgentes si afectan el mismo día o las
              próximas 12 horas, y un recordatorio previo antes de cada clase.
            </p>

            <form
              noValidate
              onSubmit={teacherForm.handleSubmit((vals) => {
                const fd = new FormData();
                fd.set(
                  "teacher_notification_email",
                  vals.teacher_notification_email
                );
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
              <div className="mx-auto max-w-lg text-center">
                <label className="block text-xs font-medium text-slate-700">
                  Correo destino del docente
                </label>
                <input
                  type="email"
                  placeholder="Ej. franck3914@gmail.com"
                  {...teacherForm.register("teacher_notification_email", {
                    validate: (v) => validateEmailOptional(v),
                  })}
                  className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-center text-sm text-slate-900 ${inputBorderClass(
                    Boolean(
                      teacherForm.formState.errors.teacher_notification_email
                    )
                  )}`}
                />
                <FieldError
                  message={
                    teacherForm.formState.errors.teacher_notification_email
                      ?.message
                  }
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Todos los avisos docentes se enviarán exclusivamente a esta
                  casilla.
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-12">
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-7">
                  <ToggleChip
                    variant="card"
                    {...teacherForm.register(
                      "teacher_notify_on_booking_changes"
                    )}
                    labelClassName="text-sm"
                  >
                    <strong className="block font-semibold">
                      Aviso instantáneo ante reservas o cancelaciones
                    </strong>
                    <span className="text-xs text-slate-600">
                      Envía un correo inmediato cada vez que un alumno reserva,
                      cancela desde Mis clases o rechaza desde el enlace de
                      confirmación, esté confirmada o pendiente.
                    </span>
                  </ToggleChip>

                  <ToggleChip
                    variant="card"
                    {...teacherForm.register("teacher_reminder_enabled", {
                      onChange: (e) => {
                        const checked = Boolean(e.target.checked);
                        setTeacherReminderEnabled(checked);
                        if (!checked) {
                          teacherForm.clearErrors(
                            "teacher_reminder_lead_minutes"
                          );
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
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800">
                      Antelación del recordatorio docente
                    </label>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Con cuánto tiempo de anticipación querés recibir el aviso
                      antes de cada clase.
                    </p>

                    <div className="mt-3 space-y-2.5">
                      <div className="relative">
                        {!teacherReminderEnabled ? (
                          <input
                            key="teacher-lead-disabled"
                            type="number"
                            disabled
                            readOnly
                            value={teacherLeadMinutes}
                            className="w-full cursor-not-allowed rounded-lg border border-slate-300 bg-white py-2 pr-12 pl-3 text-sm text-slate-900 opacity-55"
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
                            className={`w-full rounded-lg border bg-white py-2 pr-12 pl-3 text-sm text-slate-900 ${inputBorderClass(
                              Boolean(
                                teacherForm.formState.errors
                                  .teacher_reminder_lead_minutes
                              )
                            )}`}
                          />
                        )}
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
                          min
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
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
                    </div>
                  </div>

                  <div className="mt-3">
                    {!teacherReminderEnabled ? (
                      <p className="text-[11px] text-slate-500">
                        Activá el recordatorio previo para ajustar la
                        antelación.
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
                          <p className="text-[11px] font-medium text-[#0F766E]">
                            = {formatDurationClean(teacherLeadMinutes)} antes de
                            empezar la clase
                          </p>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={isSavingTeacherNotif}
                  className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                >
                  {isSavingTeacherNotif ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </section>

          {/* Tarjeta independiente: Envío de prueba manual para el docente */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:px-6">
            <form
              action={teacherTriggerAction}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Envío de prueba manual
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Verificá y dispará ahora recordatorios para tus clases
                  inminentes dentro de la ventana configurada.
                </p>
              </div>
              <button
                type="submit"
                disabled={isTriggeringTeacher}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {isTriggeringTeacher ? "Verificando..." : "Probar envío ahora"}
              </button>
            </form>
          </section>
        </div>
      ) : null}

      {/* TAB 3: CONFIGURACIÓN GLOBAL */}
      {tab === "general" ? (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Configuración global de cupos y preferencias
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Define la modalidad por defecto para todas las franjas que no
              tengan una configuración individual.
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
                fd.set("currency", vals.currency);
                fd.set("timezone", settings.timezone);
                startTransition(() => settingsAction(fd));
              })}
              className="mt-5 space-y-5"
            >
              <div
                className={`grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 ${
                  globalMode === "mixed"
                    ? "sm:grid-cols-2 lg:grid-cols-3"
                    : "sm:grid-cols-2"
                }`}
              >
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
                      ? "Cupo fijo de 1 alumno por turno o mismo grupo y tema."
                      : "Permite varios alumnos simultáneos de distintas materias."}
                  </p>
                </div>

                {globalMode === "mixed" ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Cupo máximo por turno
                    </label>
                    <input
                      key="mixed-cap"
                      type="number"
                      {...globalForm.register("default_mixed_capacity", {
                        validate: (v) =>
                          validateIntegerRange(v, 2, 20, "El cupo máximo"),
                      })}
                      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                        Boolean(
                          globalForm.formState.errors.default_mixed_capacity
                        )
                      )}`}
                    />
                    <FieldError
                      message={
                        globalForm.formState.errors.default_mixed_capacity
                          ?.message
                      }
                    />
                    {!globalForm.formState.errors.default_mixed_capacity ? (
                      <p className="mt-1 text-[11px] text-slate-500">
                        Entre 2 y 20 alumnos simultáneos.
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Moneda de precios y saldos
                  </label>
                  <select
                    {...globalForm.register("currency")}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="ARS">ARS — Peso argentino</option>
                    <option value="USD">USD — Dólar estadounidense</option>
                  </select>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Se aplica en tarifas, Cuenta corriente y reportes Excel.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  La antelación de avisos se configura en la pestaña Alumnos.
                </p>
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                >
                  {isSavingSettings ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </section>

          {/* Tarjeta 2: Disponibilidad y estado operativo del sitio */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Disponibilidad y estado del sitio
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Controlá si los alumnos pueden reservar online, informá
                  períodos de receso o activá el modo mantenimiento para hacer
                  pruebas.
                </p>
              </div>

              {settings.maintenance_enabled ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-500/12 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:text-amber-300">
                  <LuShieldAlert className="h-3.5 w-3.5" />
                  <span>Mantenimiento activo</span>
                </span>
              ) : settings.recess_enabled ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/12 px-3 py-1 text-xs font-semibold text-sky-800 dark:text-sky-300">
                  <span>Período de receso</span>
                </span>
              ) : !settings.student_booking_enabled ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  <span>Reservas solo manuales</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-[#6EE7B7]">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-[#6EE7B7]" />
                  <span>Operando normalmente</span>
                </span>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (maintenanceEnabled && !settings.maintenance_enabled) {
                  setConfirmEnableMaintenance(true);
                  return;
                }
                startTransition(() =>
                  operationalAction(buildOperationalFormData())
                );
              }}
              className="mt-5 space-y-4"
            >
              {/* 1. Reservas online */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <ToggleChip
                  variant="card"
                  checked={studentBookingEnabled}
                  onChange={(e) => setStudentBookingEnabled(e.target.checked)}
                  labelClassName="text-sm"
                >
                  <strong className="block font-semibold">
                    Permitir reservas online de alumnos
                  </strong>
                  <span className="text-xs text-slate-600">
                    Si lo desactivás, la grilla de Horarios queda en modo solo
                    consulta y avisa a los alumnos que las clases se coordinan
                    directamente con vos.
                  </span>
                </ToggleChip>
              </div>

              {/* 2. Período de receso */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <ToggleChip
                  variant="card"
                  checked={recessEnabled}
                  onChange={(e) => setRecessEnabled(e.target.checked)}
                  labelClassName="text-sm"
                >
                  <strong className="block font-semibold">
                    Activar período de receso / vacaciones
                  </strong>
                  <span className="text-xs text-slate-600">
                    Muestra el aviso de receso en el inicio, en Horarios y en
                    las vistas de alumno, y pausa automáticamente nuevas
                    reservas online (mantiene acceso a Mi cuenta y Precios).
                  </span>
                </ToggleChip>

                {recessEnabled ? (
                  <div className="grid gap-3 pt-1 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-medium text-slate-700">
                        Fecha estimada de regreso
                      </label>
                      <input
                        type="date"
                        value={recessReturnDate}
                        onChange={(e) => setRecessReturnDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        Opcional. Si la cargás, se muestra destacada al alumno.
                      </p>
                    </div>
                    <div className="sm:col-span-8">
                      <label className="block text-xs font-medium text-slate-700">
                        Mensaje breve para los alumnos
                      </label>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={recessMessage}
                        onChange={(e) => setRecessMessage(e.target.value)}
                        placeholder="Estamos en período de receso. Podés consultar tu cuenta corriente y precios; retomamos las clases normalmente al regresar."
                        className="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {/* 3. Modo mantenimiento */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <ToggleChip
                  variant="card"
                  checked={maintenanceEnabled}
                  onChange={(e) => setMaintenanceEnabled(e.target.checked)}
                  labelClassName="text-sm"
                >
                  <strong className="block font-semibold">
                    Activar modo mantenimiento
                  </strong>
                  <span className="text-xs text-slate-600">
                    Redirige a visitantes y alumnos comunes a la pantalla de
                    mantenimiento. Los administradores y los correos de prueba
                    autorizados abajo mantienen acceso completo (el cron sigue
                    activo).
                  </span>
                </ToggleChip>

                {maintenanceEnabled ? (
                  <div className="pt-1">
                    <label className="block text-xs font-medium text-slate-700">
                      Mensaje visible en la pantalla de mantenimiento
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={maintenanceMessage}
                      onChange={(e) => setMaintenanceMessage(e.target.value)}
                      placeholder="Estamos realizando mejoras y pruebas en AulaSync. Volvemos en breve."
                      className="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingOperational}
                  className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                >
                  {isSavingOperational ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>

            {/* Gestor dinámico de correos de prueba autorizados durante mantenimiento */}
            <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span>Cuentas de prueba autorizadas en mantenimiento</span>
                  <CountBadge count={maintenanceAllowedEmails.length} />
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Estos correos pueden ingresar con Google aunque el modo
                  mantenimiento esté encendido y navegan con su rol real de
                  alumno (nunca reciben permisos de administrador). Los
                  administradores siempre tienen acceso automático.
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <form
                  action={(fd) => {
                    startTransition(() => {
                      addAllowEmailAction(fd);
                      setNewTesterEmail("");
                    });
                  }}
                  className="flex gap-2"
                >
                  <input
                    name="email"
                    type="email"
                    required
                    value={newTesterEmail}
                    onChange={(e) => setNewTesterEmail(e.target.value)}
                    placeholder="correo-de-prueba@gmail.com"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={isAddingAllowEmail || !newTesterEmail.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <LuPlus className="h-3.5 w-3.5" />
                    <span>Agregar</span>
                  </button>
                </form>

                {availableStudentCandidates.length > 0 ? (
                  <form
                    action={(fd) => {
                      startTransition(() => {
                        addAllowEmailAction(fd);
                        setSelectedStudentEmail("");
                      });
                    }}
                    className="flex gap-2"
                  >
                    <select
                      name="email"
                      value={selectedStudentEmail}
                      onChange={(e) => setSelectedStudentEmail(e.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    >
                      <option value="">
                        Elegir alumno registrado para pruebas...
                      </option>
                      {availableStudentCandidates.map((st) => (
                        <option key={st.id} value={st.email}>
                          {st.name} ({st.email})
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={isAddingAllowEmail || !selectedStudentEmail}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <LuPlus className="h-3.5 w-3.5" />
                      <span>Autorizar</span>
                    </button>
                  </form>
                ) : null}
              </div>

              {maintenanceAllowedEmails.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No hay correos de prueba agregados todavía. Solo los
                  administradores podrán acceder si activás el mantenimiento.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {maintenanceAllowedEmails.map((allowedEmail) => (
                    <form
                      key={allowedEmail}
                      action={async (fd) => {
                        await removeMaintenanceAllowedEmailAction(fd);
                        toast.success("Acceso de prueba quitado", {
                          description: allowedEmail,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-1 pr-1.5 pl-3 text-xs text-slate-700"
                    >
                      <input type="hidden" name="email" value={allowedEmail} />
                      <span className="font-mono text-[11px]">
                        {allowedEmail}
                      </span>
                      <button
                        type="submit"
                        title={`Quitar acceso a ${allowedEmail}`}
                        aria-label={`Quitar acceso a ${allowedEmail}`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                      >
                        <LuX className="h-3 w-3" />
                      </button>
                    </form>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 4: HISTORIAL UNIFICADO DE NOTIFICACIONES */}
      {tab === "history" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <span>Historial de notificaciones</span>
                <CountBadge
                  count={`${filteredLogs.length} / ${notificationLogs.length}`}
                />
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
              >
                <LuTrash2 className="h-3.5 w-3.5" />
                <span>Limpiar historial</span>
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
                        <span
                          title={formatDateTimeFull24h(log.created_at)}
                          className="font-mono tabular-nums"
                        >
                          {formatDateTime24h(log.created_at)}
                        </span>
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
        open={confirmEnableMaintenance}
        title="¿Activar el modo mantenimiento ahora?"
        description="Los visitantes y alumnos que no estén en tu lista de cuentas de prueba serán redirigidos a la pantalla de mantenimiento. Los administradores y los correos autorizados seguirán ingresando normalmente."
        confirmLabel="Sí, activar mantenimiento"
        variant="warning"
        isPending={isSavingOperational}
        onCancel={() => setConfirmEnableMaintenance(false)}
        formAction={() => {
          setConfirmEnableMaintenance(false);
          startTransition(() => operationalAction(buildOperationalFormData()));
        }}
      />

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
