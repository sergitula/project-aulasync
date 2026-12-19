# Design: admin-settings-page-teacher-notifications-and-summary-notify

- **Migración aditiva**: agregar `teacher_notification_email`, `teacher_notify_on_booking_changes`, `teacher_reminder_enabled`, `teacher_reminder_lead_minutes` a `public.app_settings` y `teacher_reminder_sent_at` a `public.bookings`.
- **Correos al docente** (`src/lib/email/teacher-notifications.ts` + `templates.ts`):
  - `notifyTeacherOfBookingChange`: invocado al reservar (`/horarios/actions.ts`), al cancelar (`/mis-clases/actions.ts`) y al declinar por link de confirmación (`/api/confirmaciones/[token]/route.ts`). Non-blocking para nunca romper la acción del alumno si SMTP falla.
  - `sendTeacherUpcomingReminders`: envía recordatorio previo agrupado por `session_group_id` al docente dentro de `teacher_reminder_lead_minutes` y marca `teacher_reminder_sent_at`.
- **Cron unificado** (`/api/cron/send-confirmations/route.ts`): ejecuta `sendPendingConfirmations` cuando `reminder_dispatch_mode === "automatic"` y `sendTeacherUpcomingReminders` cuando `teacher_reminder_enabled === true`.
- **Nueva ruta `/admin/configuracion`**: formulario de Notificaciones a alumnos, Notificaciones al docente, Configuración general e historial de correos. En `/admin/horarios` se remueven esas dos pestañas y se agrega un enlace rápido a `/admin/configuracion`.
- **Resumen (`/admin`)**: agregar `confirmation_sent_at` y `student.email` a la consulta de sesiones activas y renderizar `<UpcomingSessionNotifyButton />`.
