-- =============================================================================
-- AulaSync — Patch incremental para BD de Producción (Cambio #15)
-- Ejecutar UNA VEZ en: Supabase de Producción -> SQL Editor -> New query -> Run
-- No borra ningún dato existente. Los perfiles actuales quedan habilitados.
-- =============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS can_book boolean NOT NULL DEFAULT false;

UPDATE public.profiles
SET can_book = true
WHERE can_book = false;

CREATE OR REPLACE FUNCTION private.prevent_profile_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL AND NOT private.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'No tenés permisos para modificar el rol del perfil';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'El correo electrónico se sincroniza con Google y no puede modificarse manualmente';
    END IF;
    IF NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id THEN
      RAISE EXCEPTION 'No tenés permisos para modificar la vinculación de autenticación';
    END IF;
    IF NEW.can_book IS DISTINCT FROM OLD.can_book THEN
      RAISE EXCEPTION 'Solo el docente administrador puede habilitar o pausar los permisos de reserva';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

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
  v_can_book boolean;
  v_role public.user_role;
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
  INTO v_profile_id, v_profile_completed, v_can_book, v_role
  FROM public.profiles
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF v_profile_id IS NULL OR NOT COALESCE(v_profile_completed, false) THEN
    RAISE EXCEPTION 'Completá tus datos reales en tu perfil antes de reservar un turno.';
  END IF;

  IF v_role <> 'admin' AND NOT COALESCE(v_can_book, false) THEN
    RAISE EXCEPTION 'Tu cuenta está pendiente de habilitación por el docente. Coordiná tu alta antes de reservar turnos online.';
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
    RAISE EXCEPTION 'No se encontraron bloques activos seleccionados para marcar como dictados en esta sesión.';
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

  UPDATE public.profiles
  SET can_book = true,
      updated_at = now()
  WHERE id = v_first_booking.student_id
    AND can_book = false;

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
