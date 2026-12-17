# Design: Habilitación docente, paneles desplegables, paleta por alumno y favicon

## Decisiones Técnicas
1. **Columna `profiles.can_book`**:
   - `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS can_book boolean NOT NULL DEFAULT false;`
   - Migración marca `UPDATE public.profiles SET can_book = true;` para los registros existentes antes del cambio, dejando `DEFAULT false` para futuros registros Google.
   - `private.prevent_profile_role_escalation` bloquea modificaciones de `role` y `can_book` si `NOT private.is_admin()`.
   - `book_consecutive_slots_multi` verifica `COALESCE(v_can_book, false)` antes de reservar.
   - `admin_mark_session_taught` ejecuta `UPDATE public.profiles SET can_book = true WHERE id = v_first_booking.student_id AND can_book = false;` automáticamente.
2. **Paneles desplegables en `/admin/horarios`**:
   - Estado `openToolPanel: "none" | "single" | "range"` inicializado en `"none"`.
3. **Paleta determinística por alumno**:
   - Helper `getStudentAccent(studentId: string)` con 6 paletas (sky, violet, fuchsia, amber, teal, blue) con estilos explícitos para light y dark (`dark:bg-... dark:text-... dark:border-...`) que evitan el bajo contraste del gris anterior.
4. **Favicon**:
   - Crear `src/app/icon.svg` con el diseño del logo AulaSync (birrete de graduación sobre fondo esmeralda `#059669` / `#6EE7B7`) y eliminar `src/app/favicon.ico`.
