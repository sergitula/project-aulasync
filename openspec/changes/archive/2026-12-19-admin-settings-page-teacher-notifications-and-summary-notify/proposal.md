# Proposal: Apartado /admin/configuracion, notificaciones al docente y botón Notificar en Resumen

## Why
- Las pestañas "Notificaciones (Correo)" y "Configuración global" sobrecargaban `/admin/horarios` (Agenda).
- El docente necesita recibir avisos inmediatos por correo cuando un alumno reserva o cancela un turno (especialmente cambios de último momento) y un recordatorio previo configurable antes de cada clase (ej. 30 o 60 min antes).
- En `/admin` (Próximas clases) hace falta un botón directo para notificar al alumno con los 3 estados claros (`Sin notificar`, `Esperando confirmación`, `Confirmado ✓`).
- En Vercel Hobby los crons nativos corren 1 sola vez al día; unificar el endpoint `/api/cron/send-confirmations` permite automatizar ambos recordatorios (alumnos y docente) desde `cron-job.org` cada 10 minutos sin perder los envíos manuales.

## What Changes
1. **Base de datos (100% aditiva)** + `supabase/prod-patch-change-21.sql`:
   - `app_settings`: `teacher_notification_email`, `teacher_notify_on_booking_changes`, `teacher_reminder_enabled`, `teacher_reminder_lead_minutes`.
   - `bookings`: `teacher_reminder_sent_at`.
2. **Notificaciones al docente + Cron unificado**:
   - Correos instantáneos al docente ante reservas/cancelaciones (etiquetando `[URGENTE - HOY]` si afecta el mismo día o próximas 12 h).
   - Recordatorio previo configurable al docente antes del inicio de cada clase.
   - Endpoint `/api/cron/send-confirmations` unificado para alumnos + docente.
3. **Nuevo apartado `/admin/configuracion`**:
   - Reúne Notificaciones a alumnos, Notificaciones al docente y Configuración general.
   - `/admin/horarios` queda limpio con solo `Agenda de turnos` y `Plantilla semanal`.
4. **Botón "Notificar alumno" en `/admin` (Próximas clases)** con 3 estados (`Sin notificar`, `Esperando confirmación`, `Confirmado ✓`).

## Impact
- Solo en local y rama `main` (parche SQL guardado en `supabase/prod-patch-change-21.sql` para el receso).
