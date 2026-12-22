-- Parche Cambio #33: Registro del último pulso del servicio automático (cron)
-- Permite mostrar al docente el indicador vivo "Servicio automático: Activo" en /admin/configuracion.
-- Ejecutar una sola vez en el SQL Editor de tu proyecto Supabase de PRODUCCIÓN.

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS last_cron_run_at timestamptz NULL;
