## 1. Base de datos y tipos
- [x] 1.1 Aplicar migración `student_lifecycle_and_partial_taught` en Supabase (`profiles.is_active`, `profiles.archived_at`, política `DELETE`, RPC `admin_delete_student` y actualización de `admin_mark_session_taught` con `p_taught_booking_ids`).
- [x] 1.2 Verificar advisors de seguridad/rendimiento (`get_advisors`) y regenerar `src/types/database.types.ts`.

## 2. Corrección de navegación y caché de sesión
- [x] 2.1 Desactivar `partialPrefetching` en `next.config.ts` y agregar `revalidatePath("/", "layout")` en `signOut()` y `/auth/callback`.
- [x] 2.2 Actualizar `src/components/app-navbar-client.tsx` con `prefetch={false}` en enlaces privados, cierre por clic externo con `useRef`/`pointerdown` y cierre limpio por cambio de ruta (`usePathname`).

## 3. Ciclo de vida e inactividad de alumnos
- [x] 3.1 Actualizar `src/app/admin/alumnos/page.tsx`, `actions.ts` y `students-manager.tsx` con cálculo de inactividad, filtros rápidos, botón **Eliminar** (con doble confirmación para alumnos sin historial) y **Dar de baja / Reactivar** para alumnos con historial.
- [x] 3.2 Filtrar alumnos dados de baja (`is_active = true`) en el selector de inscripción de `/admin/horarios`.

## 4. Asistencia parcial de clases dictadas
- [x] 4.1 Actualizar `markSessionTaughtByAdmin` en `src/app/admin/horarios/actions.ts` y `BookingRowItem` en `schedule-admin-client.tsx` para seleccionar bloques específicos, recalcular monto y nota automáticamente, y marcar el resto como `No dictada`.

## 5. Validación final
- [x] 5.1 Ejecutar `openspec validate "student-lifecycle-partial-attendance-and-nav-fix" --strict`, `npx tsc --noEmit`, `npm run lint` y `npm run build`.
