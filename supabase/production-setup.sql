-- =============================================================================
-- AulaSync — Script consolidado de inicialización de Base de Datos (Producción)
-- Ejecutar una sola vez en: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Migración 20261213021735: init_schema_and_rls
-- -----------------------------------------------------------------------------
-- 1. Private schema for internal security/trigger helpers
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

-- 2. Domain Enums
CREATE TYPE public.user_role AS ENUM ('student', 'admin');
CREATE TYPE public.shift_period AS ENUM ('morning', 'afternoon');
CREATE TYPE public.capacity_mode AS ENUM ('strict', 'mixed');
CREATE TYPE public.booking_status AS ENUM (
  'booked',
  'confirmed',
  'cancelled_by_student',
  'cancelled_by_admin',
  'taught',
  'not_taught'
);
CREATE TYPE public.pricing_type AS ENUM ('single_class', 'pack', 'promotion');
CREATE TYPE public.ledger_entry_type AS ENUM ('charge', 'payment');

-- 3. Core Tables
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  email text,
  first_name text,
  last_name text,
  whatsapp text,
  role public.user_role NOT NULL DEFAULT 'student',
  profile_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX profiles_email_lower_unique
  ON public.profiles (lower(email))
  WHERE email IS NOT NULL;
CREATE INDEX profiles_role_idx ON public.profiles (role);

CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.app_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  default_capacity_mode public.capacity_mode NOT NULL DEFAULT 'strict',
  default_mixed_capacity integer NOT NULL DEFAULT 2 CHECK (default_mixed_capacity >= 1),
  confirmation_lead_minutes integer NOT NULL DEFAULT 120 CHECK (confirmation_lead_minutes >= 15),
  timezone text NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
  currency text NOT NULL DEFAULT 'ARS',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE public.schedule_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  shift public.shift_period NOT NULL,
  capacity_mode public.capacity_mode,
  max_mixed_capacity integer CHECK (max_mixed_capacity IS NULL OR max_mixed_capacity >= 1),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT schedule_templates_time_valid CHECK (end_time > start_time)
);

CREATE TABLE public.schedule_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid REFERENCES public.schedule_templates(id) ON DELETE SET NULL,
  slot_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  shift public.shift_period NOT NULL,
  capacity_mode public.capacity_mode,
  max_mixed_capacity integer CHECK (max_mixed_capacity IS NULL OR max_mixed_capacity >= 1),
  is_blocked boolean NOT NULL DEFAULT false,
  blocked_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT schedule_slots_time_valid CHECK (end_time > start_time)
);

CREATE INDEX schedule_slots_template_id_idx ON public.schedule_slots (template_id);
CREATE INDEX schedule_slots_date_start_idx ON public.schedule_slots (slot_date, start_time);

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id uuid NOT NULL REFERENCES public.schedule_slots(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  group_code text,
  topic text,
  is_admin_exception boolean NOT NULL DEFAULT false,
  status public.booking_status NOT NULL DEFAULT 'booked',
  confirmation_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  confirmation_sent_at timestamptz,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX bookings_slot_id_idx ON public.bookings (slot_id);
CREATE INDEX bookings_student_id_idx ON public.bookings (student_id);
CREATE INDEX bookings_subject_id_idx ON public.bookings (subject_id);
CREATE UNIQUE INDEX bookings_unique_active_slot_student
  ON public.bookings (slot_id, student_id)
  WHERE status IN ('booked', 'confirmed');

CREATE TABLE public.pricing_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  item_type public.pricing_type NOT NULL,
  price_amount numeric(12,2) NOT NULL CHECK (price_amount >= 0),
  conditions text,
  is_default_base_rate boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX pricing_items_single_default_base_rate
  ON public.pricing_items (is_default_base_rate)
  WHERE is_default_base_rate = true;

CREATE TABLE public.ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  entry_type public.ledger_entry_type NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  note text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ledger_entries_student_id_occurred_idx ON public.ledger_entries (student_id, occurred_at DESC);
CREATE INDEX ledger_entries_booking_id_idx ON public.ledger_entries (booking_id);
CREATE INDEX ledger_entries_created_by_idx ON public.ledger_entries (created_by);

-- 4. Private Helper Functions & Triggers
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE auth_user_id = (SELECT auth.uid())
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION private.current_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT id
  FROM public.profiles
  WHERE auth_user_id = (SELECT auth.uid())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.set_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.current_profile_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION private.current_profile_id() TO authenticated;

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email text;
  v_linked_id uuid;
BEGIN
  v_email := lower(nullif(trim(NEW.email), ''));

  IF v_email IS NOT NULL THEN
    UPDATE public.profiles
    SET auth_user_id = NEW.id,
        email = v_email,
        updated_at = now()
    WHERE lower(email) = v_email
      AND auth_user_id IS NULL
    RETURNING id INTO v_linked_id;
  END IF;

  IF v_linked_id IS NULL THEN
    INSERT INTO public.profiles (auth_user_id, email, role, profile_completed)
    VALUES (NEW.id, v_email, 'student', false)
    ON CONFLICT (auth_user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_user();

CREATE OR REPLACE FUNCTION private.prevent_profile_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL AND NOT private.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'No tenÃ©s permisos para modificar el rol del perfil';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'El correo electrÃ³nico se sincroniza con Google y no puede modificarse manualmente';
    END IF;
    IF NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id THEN
      RAISE EXCEPTION 'No tenÃ©s permisos para modificar la vinculaciÃ³n de autenticaciÃ³n';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.prevent_profile_role_escalation() FROM PUBLIC;

CREATE TRIGGER profiles_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_profile_role_escalation();

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER subjects_set_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER app_settings_set_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER schedule_templates_set_updated_at
  BEFORE UPDATE ON public.schedule_templates
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER schedule_slots_set_updated_at
  BEFORE UPDATE ON public.schedule_slots
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER bookings_set_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER pricing_items_set_updated_at
  BEFORE UPDATE ON public.pricing_items
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 5. Enable Row Level Security (RLS) on all public tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies
-- profiles
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth_user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()));

CREATE POLICY "profiles_insert_admin_only"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth_user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()))
  WITH CHECK (auth_user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()));

CREATE POLICY "profiles_delete_admin_only"
  ON public.profiles FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- subjects
CREATE POLICY "subjects_select_anon_active"
  ON public.subjects FOR SELECT
  TO anon
  USING (is_active = true);

CREATE POLICY "subjects_select_authenticated"
  ON public.subjects FOR SELECT
  TO authenticated
  USING (is_active = true OR (SELECT private.is_admin()));

CREATE POLICY "subjects_insert_admin_only"
  ON public.subjects FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "subjects_update_admin_only"
  ON public.subjects FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "subjects_delete_admin_only"
  ON public.subjects FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- app_settings
CREATE POLICY "app_settings_select_public"
  ON public.app_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "app_settings_update_admin_only"
  ON public.app_settings FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- schedule_templates
CREATE POLICY "schedule_templates_admin_all"
  ON public.schedule_templates FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- schedule_slots
CREATE POLICY "schedule_slots_select_public"
  ON public.schedule_slots FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "schedule_slots_insert_admin_only"
  ON public.schedule_slots FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "schedule_slots_update_admin_only"
  ON public.schedule_slots FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "schedule_slots_delete_admin_only"
  ON public.schedule_slots FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- bookings
CREATE POLICY "bookings_select_own_or_admin"
  ON public.bookings FOR SELECT
  TO authenticated
  USING (student_id = (SELECT private.current_profile_id()) OR (SELECT private.is_admin()));

CREATE POLICY "bookings_insert_own_or_admin"
  ON public.bookings FOR INSERT
  TO authenticated
  WITH CHECK (student_id = (SELECT private.current_profile_id()) OR (SELECT private.is_admin()));

CREATE POLICY "bookings_update_own_or_admin"
  ON public.bookings FOR UPDATE
  TO authenticated
  USING (student_id = (SELECT private.current_profile_id()) OR (SELECT private.is_admin()))
  WITH CHECK (student_id = (SELECT private.current_profile_id()) OR (SELECT private.is_admin()));

CREATE POLICY "bookings_delete_admin_only"
  ON public.bookings FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- pricing_items
CREATE POLICY "pricing_items_select_anon_active"
  ON public.pricing_items FOR SELECT
  TO anon
  USING (is_active = true);

CREATE POLICY "pricing_items_select_authenticated"
  ON public.pricing_items FOR SELECT
  TO authenticated
  USING (is_active = true OR (SELECT private.is_admin()));

CREATE POLICY "pricing_items_insert_admin_only"
  ON public.pricing_items FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "pricing_items_update_admin_only"
  ON public.pricing_items FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "pricing_items_delete_admin_only"
  ON public.pricing_items FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- ledger_entries
CREATE POLICY "ledger_entries_select_own_or_admin"
  ON public.ledger_entries FOR SELECT
  TO authenticated
  USING (student_id = (SELECT private.current_profile_id()) OR (SELECT private.is_admin()));

CREATE POLICY "ledger_entries_insert_admin_only"
  ON public.ledger_entries FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "ledger_entries_update_admin_only"
  ON public.ledger_entries FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "ledger_entries_delete_admin_only"
  ON public.ledger_entries FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- -----------------------------------------------------------------------------
-- Migración 20261213033030: grant_table_and_trigger_privileges
-- -----------------------------------------------------------------------------
-- Least-privilege table grants for Data API (RLS remains enforced on every table)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- profiles (only authenticated; RLS restricts to own row or admin)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;

-- subjects (public read active, admin write)
GRANT SELECT ON public.subjects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subjects TO authenticated;

-- app_settings (public read, admin update)
GRANT SELECT ON public.app_settings TO anon;
GRANT SELECT, UPDATE ON public.app_settings TO authenticated;

-- schedule_templates (admin only via RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedule_templates TO authenticated;

-- schedule_slots (public read, admin write)
GRANT SELECT ON public.schedule_slots TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedule_slots TO authenticated;

-- bookings (authenticated own/admin via RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated;

-- pricing_items (public read active, admin write)
GRANT SELECT ON public.pricing_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_items TO authenticated;

-- ledger_entries (authenticated own read / admin write via RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ledger_entries TO authenticated;

-- Trigger functions executed in caller context during UPDATE
GRANT EXECUTE ON FUNCTION private.set_updated_at() TO authenticated;
GRANT EXECUTE ON FUNCTION private.prevent_profile_role_escalation() TO authenticated;

-- -----------------------------------------------------------------------------
-- Migración 20261213034501: schedule_rpc_and_constraints
-- -----------------------------------------------------------------------------
-- 1. Prevent duplicate slots on the exact same date & time window
CREATE UNIQUE INDEX IF NOT EXISTS schedule_slots_unique_datetime
  ON public.schedule_slots (slot_date, start_time, end_time);

-- 2. Public/anonymous schedule availability (ZERO student PII exposed)
CREATE OR REPLACE FUNCTION public.get_public_schedule_availability(
  p_from date,
  p_to date
)
RETURNS TABLE (
  slot_id uuid,
  slot_date date,
  start_time time,
  end_time time,
  shift public.shift_period,
  is_blocked boolean,
  blocked_reason text,
  effective_capacity_mode public.capacity_mode,
  effective_max_capacity integer,
  active_bookings_count integer,
  strict_subject_id uuid,
  strict_subject_name text,
  strict_group_code text,
  strict_topic text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH settings AS (
    SELECT default_capacity_mode, default_mixed_capacity
    FROM public.app_settings
    WHERE id = 1
  ),
  active_b AS (
    SELECT
      b.slot_id,
      b.subject_id,
      s.name AS subject_name,
      nullif(trim(b.group_code), '') AS clean_group_code,
      nullif(trim(b.topic), '') AS clean_topic,
      b.is_admin_exception,
      b.created_at
    FROM public.bookings b
    JOIN public.subjects s ON s.id = b.subject_id
    WHERE b.status IN ('booked', 'confirmed')
  ),
  slot_agg AS (
    SELECT
      ab.slot_id,
      count(*)::integer AS active_count,
      (array_agg(ab.subject_id ORDER BY ab.is_admin_exception ASC, ab.created_at ASC))[1] AS first_subject_id,
      (array_agg(ab.subject_name ORDER BY ab.is_admin_exception ASC, ab.created_at ASC))[1] AS first_subject_name,
      (array_agg(ab.clean_group_code ORDER BY ab.is_admin_exception ASC, ab.created_at ASC))[1] AS first_group_code,
      (array_agg(ab.clean_topic ORDER BY ab.is_admin_exception ASC, ab.created_at ASC))[1] AS first_topic
    FROM active_b ab
    GROUP BY ab.slot_id
  )
  SELECT
    sl.id AS slot_id,
    sl.slot_date,
    sl.start_time,
    sl.end_time,
    sl.shift,
    sl.is_blocked,
    sl.blocked_reason,
    COALESCE(sl.capacity_mode, st.default_capacity_mode) AS effective_capacity_mode,
    CASE
      WHEN COALESCE(sl.capacity_mode, st.default_capacity_mode) = 'strict' THEN 1
      ELSE COALESCE(sl.max_mixed_capacity, st.default_mixed_capacity)
    END AS effective_max_capacity,
    COALESCE(sa.active_count, 0) AS active_bookings_count,
    CASE
      WHEN COALESCE(sl.capacity_mode, st.default_capacity_mode) = 'strict'
        AND COALESCE(sa.active_count, 0) > 0
        AND sa.first_group_code IS NOT NULL
      THEN sa.first_subject_id
      ELSE NULL
    END AS strict_subject_id,
    CASE
      WHEN COALESCE(sl.capacity_mode, st.default_capacity_mode) = 'strict'
        AND COALESCE(sa.active_count, 0) > 0
        AND sa.first_group_code IS NOT NULL
      THEN sa.first_subject_name
      ELSE NULL
    END AS strict_subject_name,
    CASE
      WHEN COALESCE(sl.capacity_mode, st.default_capacity_mode) = 'strict'
        AND COALESCE(sa.active_count, 0) > 0
        AND sa.first_group_code IS NOT NULL
      THEN sa.first_group_code
      ELSE NULL
    END AS strict_group_code,
    CASE
      WHEN COALESCE(sl.capacity_mode, st.default_capacity_mode) = 'strict'
        AND COALESCE(sa.active_count, 0) > 0
        AND sa.first_group_code IS NOT NULL
      THEN sa.first_topic
      ELSE NULL
    END AS strict_topic
  FROM public.schedule_slots sl
  CROSS JOIN settings st
  LEFT JOIN slot_agg sa ON sa.slot_id = sl.id
  WHERE sl.slot_date BETWEEN p_from AND p_to
  ORDER BY sl.slot_date ASC, sl.start_time ASC;
$$;

-- 3. Atomic student booking respecting "Cambio de Chip" (strict) and mixed capacity
CREATE OR REPLACE FUNCTION public.book_slot(
  p_slot_id uuid,
  p_subject_id uuid,
  p_group_code text DEFAULT NULL,
  p_topic text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_profile_id uuid;
  v_profile_completed boolean;
  v_slot public.schedule_slots%ROWTYPE;
  v_settings public.app_settings%ROWTYPE;
  v_effective_mode public.capacity_mode;
  v_effective_max integer;
  v_active_count integer;
  v_existing record;
  v_clean_group text;
  v_clean_topic text;
  v_booking_id uuid;
BEGIN
  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'DebÃ©s iniciar sesiÃ³n para reservar un turno.';
  END IF;

  SELECT id, profile_completed
  INTO v_profile_id, v_profile_completed
  FROM public.profiles
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF v_profile_id IS NULL OR NOT COALESCE(v_profile_completed, false) THEN
    RAISE EXCEPTION 'CompletÃ¡ tus datos reales en tu perfil antes de reservar un turno.';
  END IF;

  -- Lock slot row to prevent concurrent overbooking
  SELECT * INTO v_slot
  FROM public.schedule_slots
  WHERE id = p_slot_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La franja horaria seleccionada no existe.';
  END IF;

  IF v_slot.is_blocked THEN
    RAISE EXCEPTION 'Esta franja horaria se encuentra bloqueada y no admite reservas.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.subjects WHERE id = p_subject_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'La materia seleccionada no estÃ¡ disponible.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bookings
    WHERE slot_id = p_slot_id
      AND student_id = v_profile_id
      AND status IN ('booked', 'confirmed')
  ) THEN
    RAISE EXCEPTION 'Ya tenÃ©s una reserva activa en esta franja horaria.';
  END IF;

  SELECT * INTO v_settings FROM public.app_settings WHERE id = 1;

  v_effective_mode := COALESCE(v_slot.capacity_mode, v_settings.default_capacity_mode);
  v_effective_max := COALESCE(v_slot.max_mixed_capacity, v_settings.default_mixed_capacity);
  v_clean_group := nullif(trim(COALESCE(p_group_code, '')), '');
  v_clean_topic := nullif(trim(COALESCE(p_topic, '')), '');

  SELECT count(*)::integer INTO v_active_count
  FROM public.bookings
  WHERE slot_id = p_slot_id
    AND status IN ('booked', 'confirmed');

  IF v_effective_mode = 'strict' THEN
    IF v_active_count > 0 THEN
      SELECT subject_id, nullif(trim(group_code), '') AS grp, nullif(trim(topic), '') AS top
      INTO v_existing
      FROM public.bookings
      WHERE slot_id = p_slot_id
        AND status IN ('booked', 'confirmed')
      ORDER BY is_admin_exception ASC, created_at ASC
      LIMIT 1;

      IF v_existing.grp IS NULL
         OR v_clean_group IS NULL
         OR v_existing.subject_id <> p_subject_id
         OR lower(v_existing.grp) <> lower(v_clean_group)
         OR lower(COALESCE(v_existing.top, '')) <> lower(COALESCE(v_clean_topic, ''))
      THEN
        RAISE EXCEPTION 'Esta franja ya estÃ¡ ocupada bajo modalidad estricta. Solo puede compartirse si coincide el mismo grupo/curso, materia y tema.';
      END IF;
    END IF;
  ELSE
    IF v_active_count >= v_effective_max THEN
      RAISE EXCEPTION 'Esta franja horaria ya alcanzÃ³ su cupo mÃ¡ximo de alumnos.';
    END IF;
  END IF;

  INSERT INTO public.bookings (
    slot_id,
    student_id,
    subject_id,
    group_code,
    topic,
    is_admin_exception,
    status
  )
  VALUES (
    p_slot_id,
    v_profile_id,
    p_subject_id,
    v_clean_group,
    v_clean_topic,
    false,
    'booked'
  )
  RETURNING id INTO v_booking_id;

  RETURN v_booking_id;
END;
$$;

-- 4. Admin manual booking (supports walk-in exception bypassing capacity/strict rules)
CREATE OR REPLACE FUNCTION public.admin_add_booking(
  p_slot_id uuid,
  p_student_id uuid,
  p_subject_id uuid,
  p_group_code text DEFAULT NULL,
  p_topic text DEFAULT NULL,
  p_is_exception boolean DEFAULT false
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_slot public.schedule_slots%ROWTYPE;
  v_settings public.app_settings%ROWTYPE;
  v_effective_mode public.capacity_mode;
  v_effective_max integer;
  v_active_count integer;
  v_booking_id uuid;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede agregar alumnos manualmente.';
  END IF;

  SELECT * INTO v_slot
  FROM public.schedule_slots
  WHERE id = p_slot_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La franja horaria no existe.';
  END IF;

  IF v_slot.is_blocked THEN
    RAISE EXCEPTION 'DesbloqueÃ¡ la franja horaria antes de asignar un alumno.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_student_id) THEN
    RAISE EXCEPTION 'El alumno seleccionado no existe.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.subjects WHERE id = p_subject_id) THEN
    RAISE EXCEPTION 'La materia seleccionada no existe.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bookings
    WHERE slot_id = p_slot_id
      AND student_id = p_student_id
      AND status IN ('booked', 'confirmed')
  ) THEN
    RAISE EXCEPTION 'Este alumno ya tiene una reserva activa en esta franja.';
  END IF;

  IF NOT COALESCE(p_is_exception, false) THEN
    SELECT * INTO v_settings FROM public.app_settings WHERE id = 1;
    v_effective_mode := COALESCE(v_slot.capacity_mode, v_settings.default_capacity_mode);
    v_effective_max := COALESCE(v_slot.max_mixed_capacity, v_settings.default_mixed_capacity);

    SELECT count(*)::integer INTO v_active_count
    FROM public.bookings
    WHERE slot_id = p_slot_id
      AND status IN ('booked', 'confirmed');

    IF (v_effective_mode = 'strict' AND v_active_count > 0)
       OR (v_effective_mode = 'mixed' AND v_active_count >= v_effective_max) THEN
      RAISE EXCEPTION 'La franja ya estÃ¡ completa. ActivÃ¡ la opciÃ³n de excepciÃ³n manual para agregar un alumno de imprevisto.';
    END IF;
  END IF;

  INSERT INTO public.bookings (
    slot_id,
    student_id,
    subject_id,
    group_code,
    topic,
    is_admin_exception,
    status
  )
  VALUES (
    p_slot_id,
    p_student_id,
    p_subject_id,
    nullif(trim(COALESCE(p_group_code, '')), ''),
    nullif(trim(COALESCE(p_topic, '')), ''),
    COALESCE(p_is_exception, false),
    'booked'
  )
  RETURNING id INTO v_booking_id;

  RETURN v_booking_id;
END;
$$;

-- 5. Student self-cancellation (frees slot immediately)
CREATE OR REPLACE FUNCTION public.cancel_own_booking(p_booking_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
  v_updated integer;
BEGIN
  v_profile_id := private.current_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'DebÃ©s iniciar sesiÃ³n para cancelar una reserva.';
  END IF;

  UPDATE public.bookings
  SET status = 'cancelled_by_student',
      cancelled_at = now(),
      updated_at = now()
  WHERE id = p_booking_id
    AND student_id = v_profile_id
    AND status IN ('booked', 'confirmed');

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated = 0 THEN
    RAISE EXCEPTION 'No se encontrÃ³ una reserva activa tuya para cancelar.';
  END IF;

  RETURN true;
END;
$$;

-- 6. Admin block slot (cancels active bookings and returns affected count)
CREATE OR REPLACE FUNCTION public.admin_block_slot(
  p_slot_id uuid,
  p_blocked_reason text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_affected integer;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede bloquear turnos.';
  END IF;

  UPDATE public.schedule_slots
  SET is_blocked = true,
      blocked_reason = nullif(trim(COALESCE(p_blocked_reason, '')), ''),
      updated_at = now()
  WHERE id = p_slot_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La franja horaria no existe.';
  END IF;

  UPDATE public.bookings
  SET status = 'cancelled_by_admin',
      cancelled_at = now(),
      updated_at = now()
  WHERE slot_id = p_slot_id
    AND status IN ('booked', 'confirmed');

  GET DIAGNOSTICS v_affected = ROW_COUNT;

  RETURN v_affected;
END;
$$;

-- 7. Least-privilege EXECUTE grants
REVOKE ALL ON FUNCTION public.get_public_schedule_availability(date, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.book_slot(uuid, uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_add_booking(uuid, uuid, uuid, text, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_own_booking(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_block_slot(uuid, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_public_schedule_availability(date, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.book_slot(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_add_booking(uuid, uuid, uuid, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_own_booking(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_block_slot(uuid, text) TO authenticated;

-- -----------------------------------------------------------------------------
-- Migración 20261213034546: tighten_rpc_security_invoker
-- -----------------------------------------------------------------------------
ALTER FUNCTION public.admin_add_booking(uuid, uuid, uuid, text, text, boolean) SECURITY INVOKER;
ALTER FUNCTION public.admin_block_slot(uuid, text) SECURITY INVOKER;
ALTER FUNCTION public.cancel_own_booking(uuid) SECURITY INVOKER;

-- -----------------------------------------------------------------------------
-- Migración 20261213075437: multi_block_sessions_and_template_unique
-- -----------------------------------------------------------------------------
-- 1. Link consecutive booked slots into a single logical study session
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS session_group_id uuid NOT NULL DEFAULT gen_random_uuid();

CREATE INDEX IF NOT EXISTS bookings_session_group_id_idx
  ON public.bookings (session_group_id);

-- 2. Prevent duplicate template blocks on the same day & time window
CREATE UNIQUE INDEX IF NOT EXISTS schedule_templates_unique_day_time
  ON public.schedule_templates (day_of_week, start_time, end_time);

-- 3. Atomic multi-block booking for students (all-or-nothing)
CREATE OR REPLACE FUNCTION public.book_consecutive_slots(
  p_slot_ids uuid[],
  p_subject_id uuid,
  p_group_code text DEFAULT NULL,
  p_topic text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_profile_id uuid;
  v_profile_completed boolean;
  v_settings public.app_settings%ROWTYPE;
  v_session_id uuid := gen_random_uuid();
  v_slot public.schedule_slots%ROWTYPE;
  v_prev_date date := NULL;
  v_prev_end time := NULL;
  v_effective_mode public.capacity_mode;
  v_effective_max integer;
  v_active_count integer;
  v_existing record;
  v_clean_group text := nullif(trim(COALESCE(p_group_code, '')), '');
  v_clean_topic text := nullif(trim(COALESCE(p_topic, '')), '');
  v_total_found integer := 0;
BEGIN
  IF p_slot_ids IS NULL OR array_length(p_slot_ids, 1) IS NULL OR array_length(p_slot_ids, 1) = 0 THEN
    RAISE EXCEPTION 'SeleccionÃ¡ al menos una franja horaria.';
  END IF;

  IF array_length(p_slot_ids, 1) > 12 THEN
    RAISE EXCEPTION 'No podÃ©s reservar mÃ¡s de 12 bloques consecutivos en una sola sesiÃ³n.';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'DebÃ©s iniciar sesiÃ³n para reservar un turno.';
  END IF;

  SELECT id, profile_completed
  INTO v_profile_id, v_profile_completed
  FROM public.profiles
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF v_profile_id IS NULL OR NOT COALESCE(v_profile_completed, false) THEN
    RAISE EXCEPTION 'CompletÃ¡ tus datos reales en tu perfil antes de reservar un turno.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.subjects WHERE id = p_subject_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'La materia seleccionada no estÃ¡ disponible.';
  END IF;

  SELECT * INTO v_settings FROM public.app_settings WHERE id = 1;

  -- Lock all requested slots in deterministic chronological order
  FOR v_slot IN
    SELECT *
    FROM public.schedule_slots
    WHERE id = ANY(p_slot_ids)
    ORDER BY slot_date ASC, start_time ASC
    FOR UPDATE
  LOOP
    v_total_found := v_total_found + 1;

    IF v_slot.is_blocked THEN
      RAISE EXCEPTION 'Una de las franjas seleccionadas se encuentra bloqueada.';
    END IF;

    IF v_prev_date IS NOT NULL THEN
      IF v_slot.slot_date <> v_prev_date OR v_slot.start_time <> v_prev_end THEN
        RAISE EXCEPTION 'Los bloques seleccionados deben ser consecutivos en el mismo dÃ­a.';
      END IF;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.bookings
      WHERE slot_id = v_slot.id
        AND student_id = v_profile_id
        AND status IN ('booked', 'confirmed')
    ) THEN
      RAISE EXCEPTION 'Ya tenÃ©s una reserva activa en alguno de los bloques seleccionados.';
    END IF;

    v_effective_mode := COALESCE(v_slot.capacity_mode, v_settings.default_capacity_mode);
    v_effective_max := COALESCE(v_slot.max_mixed_capacity, v_settings.default_mixed_capacity);

    SELECT count(*)::integer INTO v_active_count
    FROM public.bookings
    WHERE slot_id = v_slot.id
      AND status IN ('booked', 'confirmed');

    IF v_effective_mode = 'strict' THEN
      IF v_active_count > 0 THEN
        SELECT subject_id, nullif(trim(group_code), '') AS grp, nullif(trim(topic), '') AS top
        INTO v_existing
        FROM public.bookings
        WHERE slot_id = v_slot.id
          AND status IN ('booked', 'confirmed')
        ORDER BY is_admin_exception ASC, created_at ASC
        LIMIT 1;

        IF v_existing.grp IS NULL
           OR v_clean_group IS NULL
           OR v_existing.subject_id <> p_subject_id
           OR lower(v_existing.grp) <> lower(v_clean_group)
           OR lower(COALESCE(v_existing.top, '')) <> lower(COALESCE(v_clean_topic, ''))
        THEN
          RAISE EXCEPTION 'Alguno de los bloques elegidos ya estÃ¡ ocupado bajo modalidad estricta.';
        END IF;
      END IF;
    ELSE
      IF v_active_count >= v_effective_max THEN
        RAISE EXCEPTION 'Alguno de los bloques elegidos ya alcanzÃ³ su cupo mÃ¡ximo.';
      END IF;
    END IF;

    INSERT INTO public.bookings (
      slot_id,
      student_id,
      subject_id,
      group_code,
      topic,
      is_admin_exception,
      status,
      session_group_id
    )
    VALUES (
      v_slot.id,
      v_profile_id,
      p_subject_id,
      v_clean_group,
      v_clean_topic,
      false,
      'booked',
      v_session_id
    );

    v_prev_date := v_slot.slot_date;
    v_prev_end := v_slot.end_time;
  END LOOP;

  IF v_total_found <> array_length(p_slot_ids, 1) THEN
    RAISE EXCEPTION 'Alguna de las franjas horarias seleccionadas ya no existe.';
  END IF;

  RETURN v_session_id;
END;
$$;

-- 4. Admin multi-block booking (SECURITY INVOKER â€” uses admin RLS)
CREATE OR REPLACE FUNCTION public.admin_add_consecutive_bookings(
  p_slot_ids uuid[],
  p_student_id uuid,
  p_subject_id uuid,
  p_group_code text DEFAULT NULL,
  p_topic text DEFAULT NULL,
  p_is_exception boolean DEFAULT false
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_session_id uuid := gen_random_uuid();
  v_slot public.schedule_slots%ROWTYPE;
  v_settings public.app_settings%ROWTYPE;
  v_effective_mode public.capacity_mode;
  v_effective_max integer;
  v_active_count integer;
  v_total_found integer := 0;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede agregar alumnos manualmente.';
  END IF;

  IF p_slot_ids IS NULL OR array_length(p_slot_ids, 1) IS NULL OR array_length(p_slot_ids, 1) = 0 THEN
    RAISE EXCEPTION 'SeleccionÃ¡ al menos una franja horaria.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_student_id) THEN
    RAISE EXCEPTION 'El alumno seleccionado no existe.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.subjects WHERE id = p_subject_id) THEN
    RAISE EXCEPTION 'La materia seleccionada no existe.';
  END IF;

  SELECT * INTO v_settings FROM public.app_settings WHERE id = 1;

  FOR v_slot IN
    SELECT *
    FROM public.schedule_slots
    WHERE id = ANY(p_slot_ids)
    ORDER BY slot_date ASC, start_time ASC
    FOR UPDATE
  LOOP
    v_total_found := v_total_found + 1;

    IF v_slot.is_blocked THEN
      RAISE EXCEPTION 'DesbloqueÃ¡ las franjas antes de asignar un alumno.';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.bookings
      WHERE slot_id = v_slot.id
        AND student_id = p_student_id
        AND status IN ('booked', 'confirmed')
    ) THEN
      RAISE EXCEPTION 'Este alumno ya tiene una reserva activa en alguno de los bloques seleccionados.';
    END IF;

    IF NOT COALESCE(p_is_exception, false) THEN
      v_effective_mode := COALESCE(v_slot.capacity_mode, v_settings.default_capacity_mode);
      v_effective_max := COALESCE(v_slot.max_mixed_capacity, v_settings.default_mixed_capacity);

      SELECT count(*)::integer INTO v_active_count
      FROM public.bookings
      WHERE slot_id = v_slot.id
        AND status IN ('booked', 'confirmed');

      IF (v_effective_mode = 'strict' AND v_active_count > 0)
         OR (v_effective_mode = 'mixed' AND v_active_count >= v_effective_max) THEN
        RAISE EXCEPTION 'Alguno de los bloques ya estÃ¡ completo. ActivÃ¡ la excepciÃ³n manual para incorporar al alumno de imprevisto.';
      END IF;
    END IF;

    INSERT INTO public.bookings (
      slot_id,
      student_id,
      subject_id,
      group_code,
      topic,
      is_admin_exception,
      status,
      session_group_id
    )
    VALUES (
      v_slot.id,
      p_student_id,
      p_subject_id,
      nullif(trim(COALESCE(p_group_code, '')), ''),
      nullif(trim(COALESCE(p_topic, '')), ''),
      COALESCE(p_is_exception, false),
      'booked',
      v_session_id
    );
  END LOOP;

  IF v_total_found <> array_length(p_slot_ids, 1) THEN
    RAISE EXCEPTION 'Alguna de las franjas seleccionadas no existe.';
  END IF;

  RETURN v_session_id;
END;
$$;

-- 5. Cancel all active blocks in a student's booking session (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.cancel_own_booking_session(p_session_group_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
  v_updated integer;
BEGIN
  v_profile_id := private.current_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'DebÃ©s iniciar sesiÃ³n para cancelar una clase.';
  END IF;

  UPDATE public.bookings
  SET status = 'cancelled_by_student',
      cancelled_at = now(),
      updated_at = now()
  WHERE session_group_id = p_session_group_id
    AND student_id = v_profile_id
    AND status IN ('booked', 'confirmed');

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated = 0 THEN
    RAISE EXCEPTION 'No se encontraron bloques activos tuyos para cancelar en esa sesiÃ³n.';
  END IF;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.book_consecutive_slots(uuid[], uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_add_consecutive_bookings(uuid[], uuid, uuid, text, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_own_booking_session(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.book_consecutive_slots(uuid[], uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_add_consecutive_bookings(uuid[], uuid, uuid, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_own_booking_session(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- Migración 20261213082432: schedule_multi_subject_and_range_ops
-- -----------------------------------------------------------------------------
-- 1. Atomic multi-block booking supporting one subject per block within the same session_group_id
CREATE OR REPLACE FUNCTION public.book_consecutive_slots_multi(
  p_slot_ids uuid[],
  p_subject_ids uuid[],
  p_group_code text DEFAULT NULL,
  p_topic text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_profile_id uuid;
  v_profile_completed boolean;
  v_settings public.app_settings%ROWTYPE;
  v_session_id uuid := gen_random_uuid();
  v_slot public.schedule_slots%ROWTYPE;
  v_prev_date date := NULL;
  v_prev_end time := NULL;
  v_effective_mode public.capacity_mode;
  v_effective_max integer;
  v_active_count integer;
  v_existing record;
  v_clean_group text := nullif(trim(COALESCE(p_group_code, '')), '');
  v_clean_topic text := nullif(trim(COALESCE(p_topic, '')), '');
  v_total_found integer := 0;
  v_idx integer := 0;
  v_subject_id uuid;
BEGIN
  IF p_slot_ids IS NULL OR array_length(p_slot_ids, 1) IS NULL OR array_length(p_slot_ids, 1) = 0 THEN
    RAISE EXCEPTION 'SeleccionÃ¡ al menos una franja horaria.';
  END IF;

  IF array_length(p_slot_ids, 1) > 12 THEN
    RAISE EXCEPTION 'No podÃ©s reservar mÃ¡s de 12 bloques consecutivos en una sola sesiÃ³n.';
  END IF;

  IF p_subject_ids IS NULL OR array_length(p_subject_ids, 1) <> array_length(p_slot_ids, 1) THEN
    RAISE EXCEPTION 'DebÃ©s indicar una materia vÃ¡lida para cada bloque seleccionado.';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'DebÃ©s iniciar sesiÃ³n para reservar un turno.';
  END IF;

  SELECT id, profile_completed
  INTO v_profile_id, v_profile_completed
  FROM public.profiles
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF v_profile_id IS NULL OR NOT COALESCE(v_profile_completed, false) THEN
    RAISE EXCEPTION 'CompletÃ¡ tus datos reales en tu perfil antes de reservar un turno.';
  END IF;

  SELECT * INTO v_settings FROM public.app_settings WHERE id = 1;

  FOR v_slot IN
    SELECT *
    FROM public.schedule_slots
    WHERE id = ANY(p_slot_ids)
    ORDER BY slot_date ASC, start_time ASC
    FOR UPDATE
  LOOP
    v_total_found := v_total_found + 1;
    v_idx := array_position(p_slot_ids, v_slot.id);
    v_subject_id := p_subject_ids[v_idx];

    IF v_subject_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.subjects WHERE id = v_subject_id AND is_active = true
    ) THEN
      RAISE EXCEPTION 'Una de las materias seleccionadas no estÃ¡ disponible.';
    END IF;

    IF v_slot.is_blocked THEN
      RAISE EXCEPTION 'Una de las franjas seleccionadas se encuentra bloqueada.';
    END IF;

    IF v_prev_date IS NOT NULL THEN
      IF v_slot.slot_date <> v_prev_date OR v_slot.start_time <> v_prev_end THEN
        RAISE EXCEPTION 'Los bloques seleccionados deben ser consecutivos en el mismo dÃ­a.';
      END IF;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.bookings
      WHERE slot_id = v_slot.id
        AND student_id = v_profile_id
        AND status IN ('booked', 'confirmed')
    ) THEN
      RAISE EXCEPTION 'Ya tenÃ©s una reserva activa en alguno de los bloques seleccionados.';
    END IF;

    v_effective_mode := COALESCE(v_slot.capacity_mode, v_settings.default_capacity_mode);
    v_effective_max := COALESCE(v_slot.max_mixed_capacity, v_settings.default_mixed_capacity);

    SELECT count(*)::integer INTO v_active_count
    FROM public.bookings
    WHERE slot_id = v_slot.id
      AND status IN ('booked', 'confirmed');

    IF v_effective_mode = 'strict' THEN
      IF v_active_count > 0 THEN
        SELECT subject_id, nullif(trim(group_code), '') AS grp, nullif(trim(topic), '') AS top
        INTO v_existing
        FROM public.bookings
        WHERE slot_id = v_slot.id
          AND status IN ('booked', 'confirmed')
        ORDER BY is_admin_exception ASC, created_at ASC
        LIMIT 1;

        IF v_existing.grp IS NULL
           OR v_clean_group IS NULL
           OR v_existing.subject_id <> v_subject_id
           OR lower(v_existing.grp) <> lower(v_clean_group)
           OR lower(COALESCE(v_existing.top, '')) <> lower(COALESCE(v_clean_topic, ''))
        THEN
          RAISE EXCEPTION 'Alguno de los bloques elegidos ya estÃ¡ ocupado bajo modalidad estricta.';
        END IF;
      END IF;
    ELSE
      IF v_active_count >= v_effective_max THEN
        RAISE EXCEPTION 'Alguno de los bloques elegidos ya alcanzÃ³ su cupo mÃ¡ximo.';
      END IF;
    END IF;

    INSERT INTO public.bookings (
      slot_id,
      student_id,
      subject_id,
      group_code,
      topic,
      is_admin_exception,
      status,
      session_group_id
    )
    VALUES (
      v_slot.id,
      v_profile_id,
      v_subject_id,
      v_clean_group,
      v_clean_topic,
      false,
      'booked',
      v_session_id
    );

    v_prev_date := v_slot.slot_date;
    v_prev_end := v_slot.end_time;
  END LOOP;

  IF v_total_found <> array_length(p_slot_ids, 1) THEN
    RAISE EXCEPTION 'Alguna de las franjas horarias seleccionadas ya no existe.';
  END IF;

  RETURN v_session_id;
END;
$$;

-- 2. Admin block range of slots on a date (cancels only active bookings in that range)
CREATE OR REPLACE FUNCTION public.admin_block_slots_range(
  p_slot_date date,
  p_start_time time,
  p_end_time time,
  p_blocked_reason text DEFAULT NULL
)
RETURNS TABLE (
  blocked_slots integer,
  cancelled_bookings integer
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_slot_ids uuid[];
  v_blocked integer := 0;
  v_cancelled integer := 0;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede bloquear rangos horarios.';
  END IF;

  IF p_end_time <= p_start_time THEN
    RAISE EXCEPTION 'La hora de fin debe ser posterior a la hora de inicio.';
  END IF;

  SELECT array_agg(id)
  INTO v_slot_ids
  FROM public.schedule_slots
  WHERE slot_date = p_slot_date
    AND start_time >= p_start_time
    AND end_time <= p_end_time;

  IF v_slot_ids IS NULL OR array_length(v_slot_ids, 1) IS NULL THEN
    RETURN QUERY SELECT 0, 0;
    RETURN;
  END IF;

  UPDATE public.schedule_slots
  SET is_blocked = true,
      blocked_reason = nullif(trim(COALESCE(p_blocked_reason, '')), ''),
      updated_at = now()
  WHERE id = ANY(v_slot_ids);

  GET DIAGNOSTICS v_blocked = ROW_COUNT;

  UPDATE public.bookings
  SET status = 'cancelled_by_admin',
      cancelled_at = now(),
      updated_at = now()
  WHERE slot_id = ANY(v_slot_ids)
    AND status IN ('booked', 'confirmed');

  GET DIAGNOSTICS v_cancelled = ROW_COUNT;

  RETURN QUERY SELECT v_blocked, v_cancelled;
END;
$$;

-- 3. Admin safely delete empty slots (zero bookings) in a date/time range
CREATE OR REPLACE FUNCTION public.admin_delete_empty_slots_range(
  p_slot_date date,
  p_start_time time DEFAULT NULL,
  p_end_time time DEFAULT NULL
)
RETURNS TABLE (
  deleted_slots integer,
  skipped_with_bookings integer
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_deleted integer := 0;
  v_skipped integer := 0;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede eliminar turnos.';
  END IF;

  SELECT count(*)::integer
  INTO v_skipped
  FROM public.schedule_slots s
  WHERE s.slot_date = p_slot_date
    AND (p_start_time IS NULL OR s.start_time >= p_start_time)
    AND (p_end_time IS NULL OR s.end_time <= p_end_time)
    AND EXISTS (
      SELECT 1 FROM public.bookings b WHERE b.slot_id = s.id
    );

  DELETE FROM public.schedule_slots s
  WHERE s.slot_date = p_slot_date
    AND (p_start_time IS NULL OR s.start_time >= p_start_time)
    AND (p_end_time IS NULL OR s.end_time <= p_end_time)
    AND NOT EXISTS (
      SELECT 1 FROM public.bookings b WHERE b.slot_id = s.id
    );

  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  RETURN QUERY SELECT v_deleted, v_skipped;
END;
$$;

REVOKE ALL ON FUNCTION public.book_consecutive_slots_multi(uuid[], uuid[], text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_block_slots_range(date, time, time, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_empty_slots_range(date, time, time) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.book_consecutive_slots_multi(uuid[], uuid[], text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_block_slots_range(date, time, time, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_empty_slots_range(date, time, time) TO authenticated;

-- -----------------------------------------------------------------------------
-- Migración 20261213084710: email_notifications_and_slot_controls
-- -----------------------------------------------------------------------------
-- 1. Audit log for transactional emails (admin-only via RLS)
CREATE TABLE public.notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type text NOT NULL CHECK (notification_type IN ('confirmation_reminder', 'slot_suspended')),
  recipient_email text NOT NULL,
  student_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  session_group_id uuid,
  subject text NOT NULL,
  status text NOT NULL CHECK (status IN ('sent', 'failed', 'skipped_no_provider')),
  provider text,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX notification_logs_created_at_idx ON public.notification_logs (created_at DESC);
CREATE INDEX notification_logs_student_id_idx ON public.notification_logs (student_id);

ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.notification_logs TO authenticated;

CREATE POLICY "notification_logs_admin_select"
  ON public.notification_logs FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

CREATE POLICY "notification_logs_admin_insert"
  ON public.notification_logs FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

-- 2. Public confirmation/cancellation via signed confirmation_token (ZERO PII returned)
CREATE OR REPLACE FUNCTION public.respond_booking_confirmation(
  p_token uuid,
  p_action text
)
RETURNS TABLE (
  outcome text,
  slot_date date,
  start_time time,
  end_time time,
  subjects_summary text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_session_id uuid;
  v_any_status public.booking_status;
  v_active_count integer;
  v_slot_date date;
  v_start_time time;
  v_end_time time;
  v_subjects text;
BEGIN
  IF p_action NOT IN ('confirm', 'cancel') THEN
    RETURN QUERY SELECT 'invalid_action'::text, NULL::date, NULL::time, NULL::time, NULL::text;
    RETURN;
  END IF;

  SELECT b.session_group_id, b.status
  INTO v_session_id, v_any_status
  FROM public.bookings b
  WHERE b.confirmation_token = p_token
  LIMIT 1;

  IF v_session_id IS NULL THEN
    RETURN QUERY SELECT 'not_found'::text, NULL::date, NULL::time, NULL::time, NULL::text;
    RETURN;
  END IF;

  SELECT
    min(sl.slot_date),
    min(sl.start_time),
    max(sl.end_time),
    string_agg(DISTINCT su.name, ', ' ORDER BY su.name),
    count(*) FILTER (WHERE b.status IN ('booked', 'confirmed'))::integer
  INTO v_slot_date, v_start_time, v_end_time, v_subjects, v_active_count
  FROM public.bookings b
  JOIN public.schedule_slots sl ON sl.id = b.slot_id
  JOIN public.subjects su ON su.id = b.subject_id
  WHERE b.session_group_id = v_session_id;

  IF COALESCE(v_active_count, 0) = 0 THEN
    RETURN QUERY SELECT 'already_closed'::text, v_slot_date, v_start_time, v_end_time, v_subjects;
    RETURN;
  END IF;

  IF p_action = 'confirm' THEN
    UPDATE public.bookings
    SET status = 'confirmed',
        confirmed_at = COALESCE(confirmed_at, now()),
        updated_at = now()
    WHERE session_group_id = v_session_id
      AND status IN ('booked', 'confirmed');

    RETURN QUERY SELECT 'confirmed'::text, v_slot_date, v_start_time, v_end_time, v_subjects;
    RETURN;
  END IF;

  UPDATE public.bookings
  SET status = 'cancelled_by_student',
      cancelled_at = now(),
      updated_at = now()
  WHERE session_group_id = v_session_id
    AND status IN ('booked', 'confirmed');

  RETURN QUERY SELECT 'cancelled'::text, v_slot_date, v_start_time, v_end_time, v_subjects;
END;
$$;

-- 3. Admin delete empty slots across a multi-day date range (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.admin_delete_slots_by_date_range(
  p_from_date date,
  p_to_date date,
  p_start_time time DEFAULT NULL,
  p_end_time time DEFAULT NULL
)
RETURNS TABLE (
  deleted_slots integer,
  skipped_with_bookings integer
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_deleted integer := 0;
  v_skipped integer := 0;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede eliminar turnos.';
  END IF;

  IF p_to_date < p_from_date THEN
    RAISE EXCEPTION 'La fecha hasta debe ser igual o posterior a la fecha desde.';
  END IF;

  SELECT count(*)::integer
  INTO v_skipped
  FROM public.schedule_slots s
  WHERE s.slot_date BETWEEN p_from_date AND p_to_date
    AND (p_start_time IS NULL OR s.start_time >= p_start_time)
    AND (p_end_time IS NULL OR s.end_time <= p_end_time)
    AND EXISTS (
      SELECT 1 FROM public.bookings b WHERE b.slot_id = s.id
    );

  DELETE FROM public.schedule_slots s
  WHERE s.slot_date BETWEEN p_from_date AND p_to_date
    AND (p_start_time IS NULL OR s.start_time >= p_start_time)
    AND (p_end_time IS NULL OR s.end_time <= p_end_time)
    AND NOT EXISTS (
      SELECT 1 FROM public.bookings b WHERE b.slot_id = s.id
    );

  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  RETURN QUERY SELECT v_deleted, v_skipped;
END;
$$;

-- 4. Admin force-delete slot with pending bookings (blocks taught/ledger-linked classes)
CREATE OR REPLACE FUNCTION public.admin_force_delete_slot(p_slot_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_deleted_bookings integer := 0;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede eliminar turnos.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bookings b
    LEFT JOIN public.ledger_entries le ON le.booking_id = b.id
    WHERE b.slot_id = p_slot_id
      AND (b.status = 'taught' OR le.id IS NOT NULL)
  ) THEN
    RAISE EXCEPTION 'No se puede eliminar este turno porque contiene una clase dictada o movimientos de cuenta corriente.';
  END IF;

  DELETE FROM public.bookings
  WHERE slot_id = p_slot_id;

  GET DIAGNOSTICS v_deleted_bookings = ROW_COUNT;

  DELETE FROM public.schedule_slots
  WHERE id = p_slot_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La franja horaria no existe.';
  END IF;

  RETURN v_deleted_bookings;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_booking_confirmation(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_slots_by_date_range(date, date, time, time) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_force_delete_slot(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.respond_booking_confirmation(uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_slots_by_date_range(date, date, time, time) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_force_delete_slot(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- Migración 20261213230039: reminder_mode_and_clean_empty_slots
-- -----------------------------------------------------------------------------
-- 1. Add reminder dispatch mode (automatic vs manual) to app_settings
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS reminder_dispatch_mode text NOT NULL DEFAULT 'automatic'
  CHECK (reminder_dispatch_mode IN ('automatic', 'manual'));

-- 2. Allow admin to clear notification_logs history
GRANT DELETE ON public.notification_logs TO authenticated;

CREATE POLICY "notification_logs_admin_delete"
  ON public.notification_logs FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- 3. Treat slots with only cancelled bookings (no active, no taught, no ledger) as empty when deleting by date range
CREATE OR REPLACE FUNCTION public.admin_delete_slots_by_date_range(
  p_from_date date,
  p_to_date date,
  p_start_time time DEFAULT NULL,
  p_end_time time DEFAULT NULL
)
RETURNS TABLE (
  deleted_slots integer,
  skipped_with_bookings integer
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_deleted integer := 0;
  v_skipped integer := 0;
  v_deletable_ids uuid[];
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede eliminar turnos.';
  END IF;

  IF p_to_date < p_from_date THEN
    RAISE EXCEPTION 'La fecha hasta debe ser igual o posterior a la fecha desde.';
  END IF;

  SELECT count(*)::integer
  INTO v_skipped
  FROM public.schedule_slots s
  WHERE s.slot_date BETWEEN p_from_date AND p_to_date
    AND (p_start_time IS NULL OR s.start_time >= p_start_time)
    AND (p_end_time IS NULL OR s.end_time <= p_end_time)
    AND EXISTS (
      SELECT 1
      FROM public.bookings b
      LEFT JOIN public.ledger_entries le ON le.booking_id = b.id
      WHERE b.slot_id = s.id
        AND (b.status IN ('booked', 'confirmed', 'taught') OR le.id IS NOT NULL)
    );

  SELECT array_agg(s.id)
  INTO v_deletable_ids
  FROM public.schedule_slots s
  WHERE s.slot_date BETWEEN p_from_date AND p_to_date
    AND (p_start_time IS NULL OR s.start_time >= p_start_time)
    AND (p_end_time IS NULL OR s.end_time <= p_end_time)
    AND NOT EXISTS (
      SELECT 1
      FROM public.bookings b
      LEFT JOIN public.ledger_entries le ON le.booking_id = b.id
      WHERE b.slot_id = s.id
        AND (b.status IN ('booked', 'confirmed', 'taught') OR le.id IS NOT NULL)
    );

  IF v_deletable_ids IS NOT NULL AND array_length(v_deletable_ids, 1) IS NOT NULL THEN
    DELETE FROM public.bookings WHERE slot_id = ANY(v_deletable_ids);
    DELETE FROM public.schedule_slots WHERE id = ANY(v_deletable_ids);
    GET DIAGNOSTICS v_deleted = ROW_COUNT;
  END IF;

  RETURN QUERY SELECT v_deleted, v_skipped;
END;
$$;

-- -----------------------------------------------------------------------------
-- Migración 20261213234228: pricing_and_ledger_rpcs
-- -----------------------------------------------------------------------------
-- 1. Atomically designate a single pricing item as the default hourly base rate
CREATE OR REPLACE FUNCTION public.admin_set_default_base_rate(
  p_pricing_item_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede definir la tarifa base.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.pricing_items WHERE id = p_pricing_item_id) THEN
    RAISE EXCEPTION 'La tarifa seleccionada no existe.';
  END IF;

  UPDATE public.pricing_items
  SET is_default_base_rate = false,
      updated_at = now()
  WHERE is_default_base_rate = true
    AND id <> p_pricing_item_id;

  UPDATE public.pricing_items
  SET is_default_base_rate = true,
      updated_at = now()
  WHERE id = p_pricing_item_id;

  RETURN true;
END;
$$;

-- 2. Mark an entire booking session (session_group_id) as "Dictada" and create 1 ledger charge
CREATE OR REPLACE FUNCTION public.admin_mark_session_taught(
  p_session_group_id uuid,
  p_amount numeric,
  p_note text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_admin_profile_id uuid;
  v_first_booking record;
  v_updated integer;
  v_ledger_id uuid;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede marcar clases como dictadas.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'El monto del cargo debe ser mayor a cero. Si la clase no tiene cargo, marcala como No dictada.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bookings
    WHERE session_group_id = p_session_group_id
      AND status = 'taught'
  ) THEN
    RAISE EXCEPTION 'Esta clase ya fue marcada como dictada anteriormente.';
  END IF;

  SELECT b.id, b.student_id
  INTO v_first_booking
  FROM public.bookings b
  JOIN public.schedule_slots sl ON sl.id = b.slot_id
  WHERE b.session_group_id = p_session_group_id
    AND b.status IN ('booked', 'confirmed')
  ORDER BY sl.slot_date ASC, sl.start_time ASC
  LIMIT 1;

  IF v_first_booking.id IS NULL THEN
    RAISE EXCEPTION 'No se encontraron bloques activos para marcar como dictados en esta sesiÃ³n.';
  END IF;

  UPDATE public.bookings
  SET status = 'taught',
      updated_at = now()
  WHERE session_group_id = p_session_group_id
    AND status IN ('booked', 'confirmed');

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  v_admin_profile_id := private.current_profile_id();

  INSERT INTO public.ledger_entries (
    student_id,
    booking_id,
    entry_type,
    amount,
    occurred_at,
    note,
    created_by
  )
  VALUES (
    v_first_booking.student_id,
    v_first_booking.id,
    'charge',
    round(p_amount, 2),
    now(),
    nullif(trim(COALESCE(p_note, '')), ''),
    v_admin_profile_id
  )
  RETURNING id INTO v_ledger_id;

  RETURN v_ledger_id;
END;
$$;

-- 3. Mark an entire booking session as "No dictada" (generates zero charges)
CREATE OR REPLACE FUNCTION public.admin_mark_session_not_taught(
  p_session_group_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_updated integer;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede marcar clases como no dictadas.';
  END IF;

  UPDATE public.bookings
  SET status = 'not_taught',
      updated_at = now()
  WHERE session_group_id = p_session_group_id
    AND status IN ('booked', 'confirmed');

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated = 0 THEN
    RAISE EXCEPTION 'No se encontraron bloques activos para marcar como no dictados.';
  END IF;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_default_base_rate(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_mark_session_taught(uuid, numeric, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_mark_session_not_taught(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.admin_set_default_base_rate(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_mark_session_taught(uuid, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_mark_session_not_taught(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- Migración 20261214012451: add_earnings_reset_at
-- -----------------------------------------------------------------------------
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS earnings_reset_at timestamptz;

-- -----------------------------------------------------------------------------
-- Migración 20261214042657: student_lifecycle_and_partial_taught
-- -----------------------------------------------------------------------------
-- 1. Columnas de estado activo / baja en profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

-- 2. Permisos y polÃ­ticas DELETE para admin en profiles y bookings
GRANT DELETE ON public.profiles TO authenticated;
GRANT DELETE ON public.bookings TO authenticated;

DROP POLICY IF EXISTS profiles_delete_admin ON public.profiles;
CREATE POLICY profiles_delete_admin
  ON public.profiles
  FOR DELETE
  TO authenticated
  USING (private.is_admin() AND role = 'student');

DROP POLICY IF EXISTS bookings_delete_admin ON public.bookings;
CREATE POLICY bookings_delete_admin
  ON public.bookings
  FOR DELETE
  TO authenticated
  USING (private.is_admin());

-- 3. RPC para eliminaciÃ³n definitiva segura de alumno sin historial contable
CREATE OR REPLACE FUNCTION public.admin_delete_student(p_student_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_role public.user_role;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede eliminar alumnos.';
  END IF;

  SELECT role
  INTO v_role
  FROM public.profiles
  WHERE id = p_student_id;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'No se encontrÃ³ el alumno especificado.';
  END IF;

  IF v_role <> 'student' THEN
    RAISE EXCEPTION 'No se puede eliminar una cuenta de administrador.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.ledger_entries
    WHERE student_id = p_student_id
  ) THEN
    RAISE EXCEPTION 'Este alumno tiene movimientos en Cuenta Corriente. UsÃ¡ Â«Dar de bajaÂ» para conservar el historial contable.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bookings
    WHERE student_id = p_student_id
      AND status = 'taught'
  ) THEN
    RAISE EXCEPTION 'Este alumno tiene clases dictadas registradas. UsÃ¡ Â«Dar de bajaÂ» para conservar el historial.';
  END IF;

  -- Eliminar reservas pendientes/canceladas/no dictadas antes de borrar la ficha
  DELETE FROM public.bookings
  WHERE student_id = p_student_id;

  DELETE FROM public.profiles
  WHERE id = p_student_id
    AND role = 'student';

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_student(uuid) TO authenticated;

-- 4. Actualizar admin_mark_session_taught para soportar asistencia parcial por bloques
DROP FUNCTION IF EXISTS public.admin_mark_session_taught(uuid, numeric, text);

CREATE OR REPLACE FUNCTION public.admin_mark_session_taught(
  p_session_group_id uuid,
  p_amount numeric,
  p_note text DEFAULT NULL::text,
  p_taught_booking_ids uuid[] DEFAULT NULL::uuid[]
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_admin_profile_id uuid;
  v_first_booking record;
  v_ledger_id uuid;
  v_use_subset boolean;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede marcar clases como dictadas.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'El monto del cargo debe ser mayor a cero. Si la clase no tiene cargo, marcala como No dictada.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bookings
    WHERE session_group_id = p_session_group_id
      AND status = 'taught'
  ) THEN
    RAISE EXCEPTION 'Esta clase ya fue marcada como dictada anteriormente.';
  END IF;

  v_use_subset := p_taught_booking_ids IS NOT NULL AND cardinality(p_taught_booking_ids) > 0;

  IF v_use_subset THEN
    SELECT b.id, b.student_id
    INTO v_first_booking
    FROM public.bookings b
    JOIN public.schedule_slots sl ON sl.id = b.slot_id
    WHERE b.session_group_id = p_session_group_id
      AND b.status IN ('booked', 'confirmed')
      AND b.id = ANY(p_taught_booking_ids)
    ORDER BY sl.slot_date ASC, sl.start_time ASC
    LIMIT 1;
  ELSE
    SELECT b.id, b.student_id
    INTO v_first_booking
    FROM public.bookings b
    JOIN public.schedule_slots sl ON sl.id = b.slot_id
    WHERE b.session_group_id = p_session_group_id
      AND b.status IN ('booked', 'confirmed')
    ORDER BY sl.slot_date ASC, sl.start_time ASC
    LIMIT 1;
  END IF;

  IF v_first_booking.id IS NULL THEN
    RAISE EXCEPTION 'No se encontraron bloques activos seleccionados para marcar como dictados en esta sesiÃ³n.';
  END IF;

  IF v_use_subset THEN
    UPDATE public.bookings
    SET status = 'taught',
        updated_at = now()
    WHERE session_group_id = p_session_group_id
      AND status IN ('booked', 'confirmed')
      AND id = ANY(p_taught_booking_ids);

    UPDATE public.bookings
    SET status = 'not_taught',
        updated_at = now()
    WHERE session_group_id = p_session_group_id
      AND status IN ('booked', 'confirmed')
      AND NOT (id = ANY(p_taught_booking_ids));
  ELSE
    UPDATE public.bookings
    SET status = 'taught',
        updated_at = now()
    WHERE session_group_id = p_session_group_id
      AND status IN ('booked', 'confirmed');
  END IF;

  v_admin_profile_id := private.current_profile_id();

  INSERT INTO public.ledger_entries (
    student_id,
    booking_id,
    entry_type,
    amount,
    occurred_at,
    note,
    created_by
  )
  VALUES (
    v_first_booking.student_id,
    v_first_booking.id,
    'charge',
    round(p_amount, 2),
    now(),
    nullif(trim(COALESCE(p_note, '')), ''),
    v_admin_profile_id
  )
  RETURNING id INTO v_ledger_id;

  RETURN v_ledger_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_mark_session_taught(uuid, numeric, text, uuid[]) TO authenticated;

-- -----------------------------------------------------------------------------
-- Migración 20261214042825: cleanup_duplicate_delete_policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_delete_admin ON public.profiles;
DROP POLICY IF EXISTS bookings_delete_admin ON public.bookings;

-- -----------------------------------------------------------------------------
-- Migración 20261214073856: admin_revert_session_status
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_revert_session_status(
  p_session_group_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_reverted integer;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede revertir el estado de una clase.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.bookings
    WHERE session_group_id = p_session_group_id
      AND status IN ('taught', 'not_taught')
  ) THEN
    RAISE EXCEPTION 'Esta sesiÃ³n no tiene bloques marcados como Dictada o No dictada para revertir.';
  END IF;

  -- Eliminar cargo contable asociado si existÃ­a
  DELETE FROM public.ledger_entries
  WHERE entry_type = 'charge'
    AND booking_id IN (
      SELECT id
      FROM public.bookings
      WHERE session_group_id = p_session_group_id
    );

  -- Volver los bloques dictados / no dictados a estado confirmado
  UPDATE public.bookings
  SET status = 'confirmed',
      updated_at = now()
  WHERE session_group_id = p_session_group_id
    AND status IN ('taught', 'not_taught');

  GET DIAGNOSTICS v_reverted = ROW_COUNT;

  RETURN v_reverted;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_revert_session_status(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- Backfill: crear perfiles para usuarios que ya iniciaron sesión con Google
-- antes de ejecutar este script en la base nueva.
-- -----------------------------------------------------------------------------
INSERT INTO public.profiles (auth_user_id, email, role, profile_completed)
SELECT u.id, lower(u.email), 'student'::public.user_role, false
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.auth_user_id = u.id);

-- -----------------------------------------------------------------------------
-- Promover cuentas docentes a Administrador (si ya existen en profiles)
-- -----------------------------------------------------------------------------
UPDATE public.profiles
SET role = 'admin', updated_at = now()
WHERE lower(email) IN ('sergitula.50@gmail.com', 'franck3914@gmail.com');
