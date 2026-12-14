# Design: Ciclo de vida de alumnos, asistencia parcial y navegación estable

## Decisiones Técnicas
1. **Base de datos (`student_lifecycle_and_partial_taught`)**:
   - `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true, ADD COLUMN IF NOT EXISTS archived_at timestamptz;`
   - RLS `DELETE` en `public.profiles` restringida a `private.is_admin() AND role = 'student'` y `GRANT DELETE ON public.profiles TO authenticated`.
   - RPC `public.admin_delete_student(p_student_id uuid)` (`SECURITY INVOKER`, `SET search_path = ''`): valida rol admin, valida `role = 'student'`, bloquea eliminación física si existen registros en `ledger_entries` o reservas con `status = 'taught'`, elimina reservas no dictadas restantes y elimina el perfil.
   - Reemplazar `public.admin_mark_session_taught(p_session_group_id uuid, p_amount numeric, p_note text DEFAULT NULL, p_taught_booking_ids uuid[] DEFAULT NULL)` (eliminando la firma anterior de 3 parámetros para evitar ambigüedad de sobrecarga en PostgREST). Cuando `p_taught_booking_ids` no es `NULL`, valida pertenencia a `p_session_group_id` y marca los elegidos como `taught` y el resto de activos como `not_taught`.
2. **Inactividad de alumnos**:
   - En `src/app/admin/alumnos/page.tsx`, consultar `profiles` (`role = 'student'`), junto con fechas de última reserva (`bookings` + `schedule_slots.slot_date`) y último movimiento (`ledger_entries.occurred_at`), más conteo de `ledger_entries` y clases `taught` para saber exactamente qué alumnos son elegibles para eliminación física vs. baja/archivo.
3. **Asistencia parcial en `BookingRowItem`**:
   - Reemplazar inputs no controlados (`defaultValue`) por estado local sincronizado con los bloques seleccionados (`selectedBookingIds`), recalculando `amount` y `note` automáticamente cuando el docente cambia los checkboxes (mientras no haya editado manualmente el monto o mostrando un botón de recalcular si ya escribió un monto personalizado).
4. **Corrección de navegación**:
   - Quitar `partialPrefetching: true` de `next.config.ts`.
   - Añadir `prefetch={false}` en todos los `<Link>` de la barra superior hacia rutas autenticadas/dinámicas.
   - Llamar `revalidatePath("/", "layout")` en `signOut()` y en `/auth/callback`.
   - Usar `usePathname()` y un listener `pointerdown` en `document` (con `useRef`) para cerrar los menús desplegables de `AppNavbarClient` sin overlay `fixed` dentro del header con `backdrop-blur`.
