-- Parche Cambio #18: Datos públicos de contacto del docente en /precios
-- Ejecutar una sola vez en el SQL Editor de tu proyecto Supabase de PRODUCCIÓN.

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS teacher_display_name text NOT NULL DEFAULT 'Franco Tula',
  ADD COLUMN IF NOT EXISTS teacher_whatsapp text;
