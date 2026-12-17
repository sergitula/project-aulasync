-- =============================================================================
-- AulaSync — Patch incremental para BD de Producción (Cambio #14)
-- Ejecutar UNA VEZ en: Supabase de Producción -> SQL Editor -> New query -> Run
-- No borra ni modifica ningún dato existente.
-- =============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS teacher_notes text;
