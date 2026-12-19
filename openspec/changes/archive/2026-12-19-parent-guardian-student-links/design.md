# Design: parent-guardian-student-links

- Tabla `public.parent_student_links` + `public.is_parent_of(uuid)` + políticas RLS aditivas en `profiles`, `bookings`, `ledger_entries`.
- `book_consecutive_slots_multi` añade `p_target_student_id uuid DEFAULT NULL`: si viene informado y difiere de `auth.uid()`, valida `is_parent_of(p_target_student_id)` y usa ese `student_id` tanto para validar `can_book` como para insertar las reservas.
- `cancel_own_booking_session` permite cancelar cuando `student_id = auth.uid() OR public.is_parent_of(student_id)`.
- Helper compartido `src/lib/auth/linked-students.ts`: dado `supabase`, `profile` y `searchParams?.hijo`, resuelve los alumnos vinculados (`linkedStudents`) y el alumno activo (`activeStudent`, que es el propio alumno si no es padre, o el hijo seleccionado si tiene vínculos).
- UI en `/admin/alumnos` para vincular/desvincular padres con alumnos.
- UI en `/horarios`, `/mis-clases` y `/mi-cuenta` con banner + selector de hijo cuando aplica.
