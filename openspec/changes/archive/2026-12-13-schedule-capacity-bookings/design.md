# Design

## Context

El Cambio #1 dejó operativo el esquema base de 8 tablas en Supabase con RLS estricto, tipos TypeScript generados, autenticación con Google y onboarding/perfil en Next.js 16 (`cacheComponents: true` + `src/proxy.ts`). Ver `proposal.md` para la motivación y el alcance del Cambio #2.

## Goals / Non-Goals

**Goals:**
- Garantizar privacidad absoluta de los alumnos en la grilla pública mediante consultas agregadas en PostgreSQL sin exponer filas de `profiles` ni `bookings` a `anon` u otros alumnos.
- Asegurar consistencia ante concurrencia (dos alumnos reservando el mismo horario simultáneamente) mediante funciones RPC transaccionales con bloqueo de fila (`SELECT ... FOR UPDATE`).
- Proveer al docente una gestión ágil de materias, alumnos (incluyendo altas manuales), plantilla semanal, franjas, cupos, bloqueos y excepciones desde `/admin/*`.
- Proveer al alumno e invitado una grilla clara de disponibilidad en `/horarios` y seguimiento/cancelación en `/mis-clases`.

**Non-Goals:**
- Envío de correos electrónicos automáticos (Cambio #3). Al bloquear una franja con reservas activas, se cancelan las reservas y se devuelven los datos afectados para conectar el servicio de email en el Cambio #3.
- Marcación de clases `"Dictada"` / `"No dictada"` con generación de cargos en cuenta corriente (Cambio #4).
- Exportación a Excel `.xlsx` (Cambio #5) y tests automatizados (etapa final).

## Decisions

### 1. Funciones RPC atómicas y seguras en PostgreSQL
En lugar de validar reglas de cupo en TypeScript (donde dos solicitudes simultáneas podrían pasar la misma validación), toda la lógica crítica de disponibilidad, reservas y bloqueos se ejecuta dentro de funciones RPC en PostgreSQL con `SET search_path = ''`:

- **`public.get_public_schedule_availability(p_from date, p_to date)`** (`SECURITY DEFINER`, `STABLE`, `GRANT EXECUTE TO anon, authenticated`):
  - Devuelve únicamente columnas agregadas y anónimas por franja: `slot_id`, `slot_date`, `start_time`, `end_time`, `shift`, `is_blocked`, `blocked_reason`, `effective_capacity_mode`, `effective_max_capacity`, `active_bookings_count`, `strict_subject_id`, `strict_subject_name`, `strict_group_code`, `strict_topic`.
  - Para el modo `strict`, si hay al menos una reserva activa (`booked` o `confirmed`) con `is_admin_exception = false` (o si hay cualquier reserva activa), expone únicamente materia/grupo/tema agregados cuando `group_code` no es nulo (indicando que la franja es compartible por el mismo grupo/materia/tema), sin exponer jamás `student_id`, nombre, correo ni WhatsApp.
- **`public.book_slot(p_slot_id uuid, p_subject_id uuid, p_group_code text, p_topic text)`** (`SECURITY DEFINER`, `GRANT EXECUTE TO authenticated`):
  - Valida que el usuario tenga perfil verificado (`profile_completed = true`).
  - Bloquea la fila de `schedule_slots` con `SELECT ... FOR UPDATE`.
  - Verifica que la franja no esté bloqueada y sea futura (o del día en curso).
  - Verifica que la materia exista y esté activa.
  - Verifica que el alumno no tenga ya una reserva activa (`booked`/`confirmed`) en esa franja.
  - Calcula `effective_mode = COALESCE(slot.capacity_mode, app_settings.default_capacity_mode)` y `effective_max = COALESCE(slot.max_mixed_capacity, app_settings.default_mixed_capacity)`.
  - Si `effective_mode = 'strict'`:
    - Si `active_count = 0`: permite insertar.
    - Si `active_count > 0`: exige que las reservas activas existentes tengan `group_code` no vacío y coincidan en `subject_id`, `lower(trim(group_code))` y `lower(trim(topic))` con los parámetros entrantes; si no coincide, lanza una excepción clara en español.
  - Si `effective_mode = 'mixed'`:
    - Permite insertar si `active_count < effective_max`; de lo contrario lanza excepción clara.
- **`public.admin_add_booking(p_slot_id uuid, p_student_id uuid, p_subject_id uuid, p_group_code text, p_topic text, p_is_exception boolean)`** (`SECURITY DEFINER`, `GRANT EXECUTE TO authenticated`):
  - Verifica `private.is_admin()`.
  - Bloquea la franja con `FOR UPDATE`.
  - Si `p_is_exception = true`, omite restricciones de cupo/materia (solo impide duplicar el mismo alumno activo en la misma franja y exige que la franja no esté bloqueada, salvo que el docente la desbloquee primero).
  - Inserta la reserva con `is_admin_exception = p_is_exception` y `status = 'booked'`.
- **`public.cancel_own_booking(p_booking_id uuid)`** (`SECURITY DEFINER`, `GRANT EXECUTE TO authenticated`):
  - Verifica que la reserva pertenezca a `private.current_profile_id()` y esté en estado `booked` o `confirmed`.
  - Actualiza `status = 'cancelled_by_student'`, `cancelled_at = now()`, liberando el cupo inmediatamente.
- **`public.admin_block_slot(p_slot_id uuid, p_blocked_reason text)`** (`SECURITY DEFINER`, `GRANT EXECUTE TO authenticated`):
  - Verifica `private.is_admin()`.
  - Marca `schedule_slots.is_blocked = true`, `blocked_reason = p_blocked_reason`.
  - Actualiza todas las reservas activas (`booked`, `confirmed`) de esa franja a `status = 'cancelled_by_admin'`, `cancelled_at = now()` y devuelve la cantidad de reservas canceladas.

*Nota de seguridad*: Cada función `SECURITY DEFINER` se configura con `SET search_path = ''`, revoca `PUBLIC`, otorga `EXECUTE` solo al rol mínimo necesario y valida explícitamente `(SELECT auth.uid())` o `private.is_admin()` en su cuerpo.

### 2. Prevención de duplicados y Creador por Jornada
- Se agregará un índice único `schedule_slots_unique_datetime` sobre `(slot_date, start_time, end_time)` en `public.schedule_slots` y `schedule_templates_unique_day_time` sobre `(day_of_week, start_time, end_time)` en `public.schedule_templates`.
- El **Creador por Jornada** permite seleccionar múltiples días de la semana (`Lun`–`Dom`), un rango horario (ej. `09:00` a `12:00`, turno Mañana o Tarde) y la duración de bloque base (`30 min` o `60 min`), dividiendo automáticamente el rango en bloques contiguos e insertándolos con `ON CONFLICT DO NOTHING`.
- Al generar franjas desde `schedule_templates` para un rango de fechas (1, 2 o 4 semanas), se utiliza `ON CONFLICT (slot_date, start_time, end_time) DO NOTHING`, evitando duplicaciones si el docente vuelve a ejecutar el generador.

### 2b. Sesiones multi-bloque de duración flexible (`session_group_id`)
- La tabla `public.bookings` incluye `session_group_id uuid NOT NULL DEFAULT gen_random_uuid()` para agrupar bloques contiguos reservados en una misma sesión de estudio (ej. 3 bloques de 30 min = 1 h 30).
- `public.book_consecutive_slots(p_slot_ids uuid[], ...)` bloquea y valida atómicamente todos los bloques consecutivos seleccionados y los registra bajo un único `session_group_id`.
- `public.admin_add_consecutive_bookings(...)` y `public.cancel_own_booking_session(p_session_group_id)` permiten al docente inscribir y al alumno cancelar la sesión completa en una sola operación, dejando preparado el terreno para 1 correo por sesión (Cambio #3) y cálculo proporcional de tarifa (Cambio #4).

### 3. Arquitectura de rutas y UI (Next.js 16 + Cache Components)
- **Navegación compartida (`src/components/app-navbar.tsx`)**: barra superior coherente con enlaces según rol:
  - Invitado: `Horarios` (`/horarios`), `Iniciar sesión` (`/login`).
  - Alumno: `Horarios` (`/horarios`), `Mis clases` (`/mis-clases`), `Mi perfil` (`/perfil`), `Salir`.
  - Administrador: `Panel docente` (`/admin`), `Horarios` (`/admin/horarios`), `Alumnos` (`/admin/alumnos`), `Materias` (`/admin/materias`), `Grilla pública` (`/horarios`), `Mi perfil` (`/perfil`), `Salir`.
- **Páginas**:
  - `/horarios`: Server Component dentro de `<Suspense>` + `await connection()`, carga disponibilidad de los próximos 14 días (con selector de semana/filtro por turno Mañana/Tarde) y modal/panel interactivo de inscripción para alumnos autenticados.
  - `/mis-clases`: lista de reservas del alumno separadas en *Próximas* (con botón "Cancelar turno") e *Historial*.
  - `/admin`: dashboard docente con accesos rápidos a Horarios, Alumnos y Materias + métricas rápidas del día/semana.
  - `/admin/materias`: alta, edición de nombre y toggle activo/inactivo.
  - `/admin/alumnos`: buscador, listado con badge *Google* vs *Manual*, modal/formulario de alta manual ("Alumno de imprevisto") y edición inline/modal de datos personales.
  - `/admin/horarios`: pestañas o secciones claras para:
    1. **Configuración global** (regla "Cambio de Chip" vs Mixto, límite N, zona horaria y moneda).
    2. **Plantilla semanal** (Lunes a Domingo, Mañana/Tarde) + botón *"Generar franjas"* (1, 2 o 4 semanas).
    3. **Agenda de franjas concretas** (crear franja puntual, ver alumnos inscriptos con detalle, cambiar cupo individual, agregar alumno manual por excepción y bloquear/desbloquear turno).

## Risks / Trade-offs

- **Consistencia de comparación de "mismo grupo y tema" en modo `strict`** → Los alumnos podrían escribir distinto el grupo/tema ("4°A" vs "4a"). Mitigación: normalizar comparando `lower(trim(...))` en SQL y, cuando una franja ya está ocupada y tiene `group_code`, mostrar en `/horarios` el botón *"Unirme a este grupo"* que precarga automáticamente la misma materia, código de grupo y tema para evitar errores de tipeo.
- **Uso de `SECURITY DEFINER` en RPCs públicas** → Mitigación: `get_public_schedule_availability` jamás selecciona columnas de `profiles`, y las RPCs de escritura validan explícitamente `auth.uid()` y `private.is_admin()`, verificando luego con `get_advisors(security)`.

## Migration Plan

1. Aplicar migración `schedule_rpc_and_constraints` vía Supabase MCP (`apply_migration`) con el índice único en `schedule_slots` y las 5 funciones RPC.
2. Verificar con `get_advisors` (`security` y `performance`) y regenerar `src/types/database.types.ts`.
3. Implementar componentes, Server Actions y páginas en Next.js 16 respetando `<Suspense>` + `await connection()`.
4. Validar con `npx tsc --noEmit`, `npm run lint` y `npm run build`.
