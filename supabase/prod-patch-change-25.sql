-- Parche Cambio #25: Notificaciones opcionales al alumno por inscripción o baja manual del docente
-- Ambos flags arrancan desactivados (false) por defecto.
-- Ejecutar una sola vez en el SQL Editor de tu proyecto Supabase de PRODUCCIÓN.

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS notify_student_on_admin_add boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS notify_student_on_admin_remove boolean NOT NULL DEFAULT false;
