-- Parche Cambio #22: Vínculos Padres/Tutores <-> Alumnos con RLS y RPCs actualizadas
-- Ejecutar una sola vez en el SQL Editor de tu proyecto Supabase de PRODUCCIÓN durante el receso.

CREATE TABLE IF NOT EXISTS public.parent_student_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  relationship_label text NOT NULL DEFAULT 'Padre / Madre / Tutor',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT parent_student_links_unique UNIQUE (parent_id, student_id),
  CONSTRAINT parent_student_links_no_self CHECK (parent_id <> student_id)
);

CREATE INDEX IF NOT EXISTS idx_parent_student_links_parent
  ON public.parent_student_links(parent_id);
CREATE INDEX IF NOT EXISTS idx_parent_student_links_student
  ON public.parent_student_links(student_id);

ALTER TABLE public.parent_student_links ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.parent_student_links TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_parent_of(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.parent_student_links
    WHERE parent_id = private.current_profile_id()
      AND student_id = p_student_id
  );
$$;

DROP POLICY IF EXISTS "Users can view own parent links" ON public.parent_student_links;
CREATE POLICY "Users can view own parent links"
  ON public.parent_student_links
  FOR SELECT
  TO authenticated
  USING (
    parent_id = private.current_profile_id()
    OR student_id = private.current_profile_id()
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "Admins manage parent links" ON public.parent_student_links;
CREATE POLICY "Admins manage parent links"
  ON public.parent_student_links
  FOR ALL
  TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "Parents can view linked students" ON public.profiles;
CREATE POLICY "Parents can view linked students"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (private.is_parent_of(id));

DROP POLICY IF EXISTS "Parents can view linked students bookings" ON public.bookings;
CREATE POLICY "Parents can view linked students bookings"
  ON public.bookings
  FOR SELECT
  TO authenticated
  USING (private.is_parent_of(student_id));

DROP POLICY IF EXISTS "Parents can view linked students ledger" ON public.ledger_entries;
CREATE POLICY "Parents can view linked students ledger"
  ON public.ledger_entries
  FOR SELECT
  TO authenticated
  USING (private.is_parent_of(student_id));

DROP FUNCTION IF EXISTS public.book_consecutive_slots_multi(uuid[], uuid[], text, text, text);

CREATE OR REPLACE FUNCTION public.book_consecutive_slots_multi(
  p_slot_ids uuid[],
  p_subject_ids uuid[],
  p_group_code text DEFAULT NULL::text,
  p_topic text DEFAULT NULL::text,
  p_modality text DEFAULT 'presencial'::text,
  p_target_student_id uuid DEFAULT NULL::uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid;
  v_caller_id uuid;
  v_caller_completed boolean;
  v_caller_role public.user_role;
  v_profile_id uuid;
  v_can_book boolean;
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
  v_clean_modality text := CASE WHEN lower(trim(COALESCE(p_modality, ''))) = 'virtual' THEN 'virtual' ELSE 'presencial' END;
  v_total_found integer := 0;
  v_idx integer := 0;
  v_subject_id uuid;
BEGIN
  IF p_slot_ids IS NULL OR array_length(p_slot_ids, 1) IS NULL OR array_length(p_slot_ids, 1) = 0 THEN
    RAISE EXCEPTION 'Seleccioná al menos una franja horaria.';
  END IF;

  IF array_length(p_slot_ids, 1) > 12 THEN
    RAISE EXCEPTION 'No podés reservar más de 12 bloques consecutivos en una sola sesión.';
  END IF;

  IF p_subject_ids IS NULL OR array_length(p_subject_ids, 1) <> array_length(p_slot_ids, 1) THEN
    RAISE EXCEPTION 'Debés indicar una materia válida para cada bloque seleccionado.';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debés iniciar sesión para reservar un turno.';
  END IF;

  SELECT id, profile_completed, can_book, role
  INTO v_caller_id, v_caller_completed, v_can_book, v_caller_role
  FROM public.profiles
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF v_caller_id IS NULL OR NOT COALESCE(v_caller_completed, false) THEN
    RAISE EXCEPTION 'Completá tus datos reales en tu perfil antes de reservar un turno.';
  END IF;

  IF p_target_student_id IS NOT NULL AND p_target_student_id <> v_caller_id THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.parent_student_links
      WHERE parent_id = v_caller_id
        AND student_id = p_target_student_id
    ) THEN
      RAISE EXCEPTION 'No tenés permiso para reservar turnos en nombre de este alumno.';
    END IF;

    SELECT id, can_book
    INTO v_profile_id, v_can_book
    FROM public.profiles
    WHERE id = p_target_student_id
      AND is_active = true
    LIMIT 1;

    IF v_profile_id IS NULL THEN
      RAISE EXCEPTION 'El alumno vinculado no se encuentra activo.';
    END IF;
  ELSE
    v_profile_id := v_caller_id;
  END IF;

  IF v_caller_role <> 'admin' AND NOT COALESCE(v_can_book, false) THEN
    RAISE EXCEPTION 'La cuenta del alumno está pendiente de habilitación por el docente. Coordiná el alta antes de reservar turnos online.';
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
      RAISE EXCEPTION 'Una de las materias seleccionadas no está disponible.';
    END IF;

    IF v_slot.is_blocked THEN
      RAISE EXCEPTION 'Una de las franjas seleccionadas se encuentra bloqueada.';
    END IF;

    IF v_prev_date IS NOT NULL THEN
      IF v_slot.slot_date <> v_prev_date OR v_slot.start_time <> v_prev_end THEN
        RAISE EXCEPTION 'Los bloques seleccionados deben ser consecutivos en el mismo día.';
      END IF;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.bookings
      WHERE slot_id = v_slot.id
        AND student_id = v_profile_id
        AND status IN ('booked', 'confirmed')
    ) THEN
      RAISE EXCEPTION 'Ya existe una reserva activa en alguno de los bloques seleccionados.';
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
          RAISE EXCEPTION 'Alguno de los bloques elegidos ya está ocupado bajo modalidad estricta.';
        END IF;
      END IF;
    ELSE
      IF v_active_count >= v_effective_max THEN
        RAISE EXCEPTION 'Alguno de los bloques elegidos ya alcanzó su cupo máximo.';
      END IF;
    END IF;

    INSERT INTO public.bookings (
      slot_id,
      student_id,
      subject_id,
      group_code,
      topic,
      modality,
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
      v_clean_modality,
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
$function$;

REVOKE ALL ON FUNCTION public.book_consecutive_slots_multi(uuid[], uuid[], text, text, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.book_consecutive_slots_multi(uuid[], uuid[], text, text, text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_own_booking_session(p_session_group_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_profile_id uuid;
  v_updated integer;
BEGIN
  v_profile_id := private.current_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Debés iniciar sesión para cancelar una clase.';
  END IF;

  UPDATE public.bookings
  SET status = 'cancelled_by_student',
      cancelled_at = now(),
      updated_at = now()
  WHERE session_group_id = p_session_group_id
    AND (
      student_id = v_profile_id
      OR private.is_parent_of(student_id)
    )
    AND status IN ('booked', 'confirmed');

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated = 0 THEN
    RAISE EXCEPTION 'No se encontraron bloques activos para cancelar en esa sesión.';
  END IF;

  RETURN v_updated;
END;
$function$;

REVOKE ALL ON FUNCTION public.cancel_own_booking_session(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_own_booking_session(uuid) TO authenticated;
