"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { sendTeacherUpcomingReminders } from "@/lib/email/teacher-notifications";

export interface ConfigActionState {
  error?: string;
  success?: string;
}

export async function updateTeacherNotificationSettingsAction(
  _prev: ConfigActionState,
  formData: FormData
): Promise<ConfigActionState> {
  const { supabase } = await requireAdmin();

  const email = String(formData.get("teacher_notification_email") ?? "").trim();
  const notifyChanges =
    formData.get("teacher_notify_on_booking_changes") === "on";
  const reminderEnabled = formData.get("teacher_reminder_enabled") === "on";
  const leadMinutes = Math.round(
    Number(formData.get("teacher_reminder_lead_minutes") ?? 30)
  );

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Ingresá un correo electrónico válido para el docente." };
  }
  if (!Number.isFinite(leadMinutes) || leadMinutes < 5 || leadMinutes > 1440) {
    return {
      error: "La antelación del recordatorio docente debe estar entre 5 y 1440 minutos.",
    };
  }

  const { error } = await supabase
    .from("app_settings")
    .update({
      teacher_notification_email: email || null,
      teacher_notify_on_booking_changes: notifyChanges,
      teacher_reminder_enabled: reminderEnabled,
      teacher_reminder_lead_minutes: leadMinutes,
    })
    .eq("id", 1);

  if (error) {
    return {
      error: "No se pudieron guardar las notificaciones del docente.",
    };
  }

  revalidatePath("/admin/configuracion");
  revalidatePath("/admin");
  return {
    success: "Configuración de notificaciones al docente guardada.",
  };
}

export async function triggerTeacherRemindersNowAction(): Promise<ConfigActionState> {
  const { supabase } = await requireAdmin();
  const summary = await sendTeacherUpcomingReminders(supabase, {
    forceRun: true,
  });

  revalidatePath("/admin/configuracion");

  if (summary.skippedNoEmail) {
    return {
      error:
        "Configurá primero el correo electrónico del docente y guardá los cambios.",
    };
  }
  if (summary.candidates === 0) {
    return {
      success:
        "No hay clases próximas dentro de la ventana configurada pendientes de recordatorio docente.",
    };
  }
  if (summary.skippedNoProvider > 0) {
    return {
      error:
        "Falta configurar el proveedor SMTP / Resend en las variables de entorno del servidor.",
    };
  }
  if (summary.failed > 0 && summary.sent === 0) {
    return {
      error:
        "Falló el envío del correo al docente. Revisá las credenciales SMTP.",
    };
  }

  return {
    success: `Se envió ${summary.sent} recordatorio(s) de clase próxima al correo del docente.`,
  };
}

export async function updateAdminManualNotificationPrefsAction(
  _prev: ConfigActionState,
  formData: FormData
): Promise<ConfigActionState> {
  const { supabase } = await requireAdmin();
  const notifyOnAdd = formData.get("notify_student_on_admin_add") === "on";
  const notifyOnRemove =
    formData.get("notify_student_on_admin_remove") === "on";

  const { error } = await supabase
    .from("app_settings")
    .update({
      notify_student_on_admin_add: notifyOnAdd,
      notify_student_on_admin_remove: notifyOnRemove,
    })
    .eq("id", 1);

  if (error) {
    return {
      error: "No se pudieron guardar las preferencias de notificaciones manuales.",
    };
  }

  revalidatePath("/admin/configuracion");
  revalidatePath("/admin/horarios");
  return {
    success:
      "Preferencias de notificación por inscripciones/bajas manuales guardadas.",
  };
}

export async function updateStudentNotificationSettingsAction(
  _prev: ConfigActionState,
  formData: FormData
): Promise<ConfigActionState> {
  const { supabase } = await requireAdmin();

  const dispatchMode =
    String(formData.get("reminder_dispatch_mode") ?? "automatic") === "manual"
      ? "manual"
      : "automatic";
  const notifyOnAdd = formData.get("notify_student_on_admin_add") === "on";
  const notifyOnRemove =
    formData.get("notify_student_on_admin_remove") === "on";

  const updatePayload: {
    reminder_dispatch_mode: "automatic" | "manual";
    confirmation_lead_minutes?: number;
    notify_student_on_admin_add: boolean;
    notify_student_on_admin_remove: boolean;
  } = {
    reminder_dispatch_mode: dispatchMode,
    notify_student_on_admin_add: notifyOnAdd,
    notify_student_on_admin_remove: notifyOnRemove,
  };

  if (dispatchMode === "automatic") {
    const rawLead = Number(formData.get("confirmation_lead_minutes"));
    if (!Number.isInteger(rawLead) || rawLead < 15 || rawLead > 1440) {
      return {
        error: "La antelación de aviso debe estar entre 15 y 1440 minutos.",
      };
    }
    updatePayload.confirmation_lead_minutes = rawLead;
  }

  const { error } = await supabase
    .from("app_settings")
    .update(updatePayload)
    .eq("id", 1);

  if (error) {
    return {
      error: "No se pudieron guardar las notificaciones para alumnos.",
    };
  }

  revalidatePath("/admin/configuracion");
  revalidatePath("/admin/horarios");
  return {
    success: "Preferencias de notificaciones a alumnos guardadas.",
  };
}

export async function updateSiteOperationalSettingsAction(
  _prev: ConfigActionState,
  formData: FormData
): Promise<ConfigActionState> {
  const { supabase } = await requireAdmin();

  const studentBookingEnabled =
    formData.get("student_booking_enabled") === "on";
  const recessEnabled = formData.get("recess_enabled") === "on";
  const recessReturnDateRaw = String(
    formData.get("recess_return_date") ?? ""
  ).trim();
  const recessMessage = String(formData.get("recess_message") ?? "").trim();
  const maintenanceEnabled = formData.get("maintenance_enabled") === "on";
  const maintenanceMessage = String(
    formData.get("maintenance_message") ?? ""
  ).trim();

  if (
    recessReturnDateRaw &&
    !/^\d{4}-\d{2}-\d{2}$/.test(recessReturnDateRaw)
  ) {
    return { error: "Ingresá una fecha estimada de regreso válida." };
  }
  if (recessMessage.length > 500) {
    return {
      error: "El mensaje de receso no puede superar los 500 caracteres.",
    };
  }
  if (maintenanceMessage.length > 500) {
    return {
      error: "El mensaje de mantenimiento no puede superar los 500 caracteres.",
    };
  }

  const { error } = await supabase
    .from("app_settings")
    .update({
      student_booking_enabled: studentBookingEnabled,
      recess_enabled: recessEnabled,
      recess_return_date: recessReturnDateRaw || null,
      recess_message: recessMessage || null,
      maintenance_enabled: maintenanceEnabled,
      maintenance_message: maintenanceMessage || null,
    })
    .eq("id", 1);

  if (error) {
    return {
      error: "No se pudo guardar el estado operativo de la plataforma.",
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/horarios");
  revalidatePath("/precios");
  revalidatePath("/mantenimiento");
  revalidatePath("/admin/configuracion");
  revalidatePath("/admin");

  return {
    success: "Estado operativo del sitio actualizado.",
  };
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function addMaintenanceAllowedEmailAction(
  _prev: ConfigActionState,
  formData: FormData
): Promise<ConfigActionState> {
  const { supabase } = await requireAdmin();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!email || !SIMPLE_EMAIL_REGEX.test(email)) {
    return { error: "Ingresá un correo electrónico válido." };
  }

  const { error } = await supabase
    .from("site_maintenance_allowlist")
    .insert({ email });

  if (error) {
    if (error.code === "23505") {
      return { error: "Ese correo ya está autorizado para pruebas." };
    }
    return { error: "No se pudo agregar el correo a la lista de pruebas." };
  }

  revalidatePath("/admin/configuracion");
  return { success: `${email} autorizado para pruebas en mantenimiento.` };
}

export async function removeMaintenanceAllowedEmailAction(
  formData: FormData
): Promise<void> {
  const { supabase } = await requireAdmin();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!email) return;

  await supabase
    .from("site_maintenance_allowlist")
    .delete()
    .eq("email", email);

  revalidatePath("/admin/configuracion");
}
