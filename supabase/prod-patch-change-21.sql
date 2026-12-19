-- Parche Cambio #21: Notificaciones al docente y recordatorio previo configurable
-- Ejecutar una sola vez en el SQL Editor de tu proyecto Supabase de PRODUCCIÓN durante el receso.

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS teacher_notification_email text,
  ADD COLUMN IF NOT EXISTS teacher_notify_on_booking_changes boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS teacher_reminder_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS teacher_reminder_lead_minutes integer NOT NULL DEFAULT 30;

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS teacher_reminder_sent_at timestamptz;
