-- =============================================================================
-- AulaSync — Patch incremental para BD de Producción (Cambio #13)
-- Ejecutar UNA VEZ en: Supabase de Producción -> SQL Editor -> New query -> Run
-- No borra ni modifica ningún dato existente.
-- =============================================================================

-- 1. Columna modality ('presencial' | 'virtual') en bookings
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS modality text NOT NULL DEFAULT 'presencial'
  CHECK (modality IN ('presencial', 'virtual'));

-- 2. Actualizar book_consecutive_slots_multi con parámetro p_modality
DROP FUNCTION IF EXISTS public.book_consecutive_slots_multi(uuid[], uuid[], text, text);

CREATE OR REPLACE FUNCTION public.book_consecutive_slots_multi(
  p_slot_ids uuid[],
  p_subject_ids uuid[],
  p_group_code text DEFAULT NULL::text,
  p_topic text DEFAULT NULL::text,
  p_modality text DEFAULT 'presencial'::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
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

  SELECT id, profile_completed
  INTO v_profile_id, v_profile_completed
  FROM public.profiles
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF v_profile_id IS NULL OR NOT COALESCE(v_profile_completed, false) THEN
    RAISE EXCEPTION 'Completá tus datos reales en tu perfil antes de reservar un turno.';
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
      RAISE EXCEPTION 'Ya tenés una reserva activa en alguno de los bloques seleccionados.';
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
$$;

GRANT EXECUTE ON FUNCTION public.book_consecutive_slots_multi(uuid[], uuid[], text, text, text) TO authenticated;

-- 3. Actualizar admin_add_consecutive_bookings con parámetro p_modality
DROP FUNCTION IF EXISTS public.admin_add_consecutive_bookings(uuid[], uuid, uuid, text, text, boolean);

CREATE OR REPLACE FUNCTION public.admin_add_consecutive_bookings(
  p_slot_ids uuid[],
  p_student_id uuid,
  p_subject_id uuid,
  p_group_code text DEFAULT NULL::text,
  p_topic text DEFAULT NULL::text,
  p_is_exception boolean DEFAULT false,
  p_modality text DEFAULT 'presencial'::text
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path TO ''
AS $$
DECLARE
  v_session_id uuid := gen_random_uuid();
  v_slot public.schedule_slots%ROWTYPE;
  v_settings public.app_settings%ROWTYPE;
  v_effective_mode public.capacity_mode;
  v_effective_max integer;
  v_active_count integer;
  v_total_found integer := 0;
  v_clean_modality text := CASE WHEN lower(trim(COALESCE(p_modality, ''))) = 'virtual' THEN 'virtual' ELSE 'presencial' END;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Solo el docente administrador puede agregar alumnos manualmente.';
  END IF;

  IF p_slot_ids IS NULL OR array_length(p_slot_ids, 1) IS NULL OR array_length(p_slot_ids, 1) = 0 THEN
    RAISE EXCEPTION 'Seleccioná al menos una franja horaria.';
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
      RAISE EXCEPTION 'Desbloqueá las franjas antes de asignar un alumno.';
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
        RAISE EXCEPTION 'Alguno de los bloques ya está completo. Activá la excepción manual para incorporar al alumno de imprevisto.';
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
      p_student_id,
      p_subject_id,
      nullif(trim(COALESCE(p_group_code, '')), ''),
      nullif(trim(COALESCE(p_topic, '')), ''),
      v_clean_modality,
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

GRANT EXECUTE ON FUNCTION public.admin_add_consecutive_bookings(uuid[], uuid, uuid, text, text, boolean, text) TO authenticated;
