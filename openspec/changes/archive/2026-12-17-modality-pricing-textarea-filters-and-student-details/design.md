# Design: Modalidad Presencial/Virtual, textareas en precios y filtros en Agenda

## Decisiones Técnicas
1. **Columna `bookings.modality`**:
   - `ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS modality text NOT NULL DEFAULT 'presencial' CHECK (modality IN ('presencial', 'virtual'));`
   - Actualizar `book_consecutive_slots_multi` y `admin_add_consecutive_bookings` (eliminando sobrecargas antiguas para evitar ambigüedad en PostgREST) agregando `p_modality text DEFAULT 'presencial'`.
   - Exportar el mismo SQL idempotente a `supabase/prod-patch-change-13.sql` para ejecutar en 1 paso en la BD de producción.
2. **Privacidad en `/horarios`**:
   - `myBookings` en `src/app/horarios/page.tsx` consulta solo `.eq("student_id", profile.id)` incluyendo `modality`, `topic`, `group_code` y `subject:subjects(name)`. Nunca toca datos de otros alumnos.
   - Preferencias de visualización del alumno guardadas en `localStorage` (`aulasync.studentTableCols`) mediante `useSyncExternalStore` (cumpliendo React 19 ESLint).
3. **Banner de confirmación obligatoria**:
   - Callout destacado en `src/app/horarios/schedule-grid-client.tsx` visible para todos los visitantes y alumnos antes de la grilla.
4. **Filtros y Modalidad en `/admin/horarios`**:
   - Estado `agendaShiftFilter: "all" | "morning" | "afternoon"` aplicado a `visibleSlots`.
   - Extender `TableDisplayCols` con `modality: boolean` (default `true`).
