-- =============================================================================
-- Parche SQL para Producción — Controles operativos de plataforma
-- (Reservas online activables, Período de receso y Modo mantenimiento)
-- Idempotente y seguro para ejecutar en Supabase SQL Editor antes de desplegar.
-- =============================================================================

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS student_booking_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS recess_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS recess_return_date date NULL,
  ADD COLUMN IF NOT EXISTS recess_message text NULL,
  ADD COLUMN IF NOT EXISTS maintenance_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS maintenance_message text NULL;

CREATE TABLE IF NOT EXISTS public.site_maintenance_allowlist (
  email text PRIMARY KEY CHECK (email = lower(btrim(email)) AND email <> ''),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_maintenance_allowlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS site_maintenance_allowlist_admin_all ON public.site_maintenance_allowlist;
CREATE POLICY site_maintenance_allowlist_admin_all
  ON public.site_maintenance_allowlist
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE OR REPLACE FUNCTION public.can_access_during_maintenance()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_maintenance_enabled boolean;
  v_email text;
BEGIN
  SELECT maintenance_enabled
  INTO v_maintenance_enabled
  FROM public.app_settings
  WHERE id = 1;

  IF NOT COALESCE(v_maintenance_enabled, false) THEN
    RETURN true;
  END IF;

  IF (SELECT private.is_admin()) THEN
    RETURN true;
  END IF;

  v_email := lower(btrim(coalesce((SELECT auth.jwt() ->> 'email'), '')));
  IF v_email = '' THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.site_maintenance_allowlist
    WHERE email = v_email
  );
END;
$$;

REVOKE ALL ON FUNCTION public.can_access_during_maintenance() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.can_access_during_maintenance() FROM anon;
GRANT EXECUTE ON FUNCTION public.can_access_during_maintenance() TO authenticated;
