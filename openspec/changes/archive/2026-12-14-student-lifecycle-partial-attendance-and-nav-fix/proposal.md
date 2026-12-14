# Change: Ciclo de vida de alumnos, asistencia parcial de sesiones y corrección de navegación

## Why
1. **Gestión de alumnos inactivos o erróneos (`/admin/alumnos`)**: El docente necesita poder eliminar alumnos cargados manualmente (o que se registraron con Google pero nunca cursaron), identificar fácilmente cuánto tiempo lleva inactivo cada alumno, y dar de baja/archivar alumnos con historial sin destruir registros contables ni reportes Excel.
2. **Asistencia parcial en reservas de múltiples bloques (`/admin/horarios`)**: Cuando un alumno reserva 2 horas o más pero solo asiste a 1 hora, el docente necesita marcar únicamente los bloques efectivamente dictados, recalcular automáticamente el monto proporcional y marcar los bloques restantes como `No dictada` (liberando el cupo si aún son futuros).
3. **Navegación confiable entre rutas autenticadas**: Al alternar entre sesiones (Admin ↔ Alumno) o navegar desde la barra superior, el prefetch parcial de Next.js 16 (`partialPrefetching: true`) y la caché de cliente sin revalidación al cerrar sesión provocan redirecciones obsoletas (ej. volver a `/perfil` o `/admin`) y clics que no navegan hasta recargar la página.

## What Changes
- **Base de datos (Supabase)**:
  - Agregar columnas `is_active boolean NOT NULL DEFAULT true` y `archived_at timestamptz` en `public.profiles`.
  - Crear política `DELETE` y RPC `public.admin_delete_student(p_student_id uuid)` para eliminación física segura solo cuando el alumno no posee movimientos contables ni clases dictadas.
  - Actualizar RPC `public.admin_mark_session_taught` para aceptar un listado opcional `p_taught_booking_ids uuid[]`, marcando esos bloques como `taught` y los bloques activos no seleccionados de la misma `session_group_id` como `not_taught`.
- **Padrón de alumnos (`/admin/alumnos`)**:
  - Calcular y mostrar el período de inactividad de cada alumno según su última actividad (última clase/reserva, último pago o fecha de alta).
  - Agregar filtros rápidos (`Activos`, `Inactivos (+30 días)`, `Dados de baja`, `Todos`).
  - Incorporar botón **Eliminar** (doble confirmación) para alumnos sin historial contable ni clases dictadas, y botón **Dar de baja / Reactivar** para alumnos con historial.
  - Excluir alumnos dados de baja de los selectores de inscripción rápida en `/admin/horarios`.
- **Asistencia parcial en Agenda (`/admin/horarios`)**:
  - En el formulario de **Marcar Dictada**, mostrar checkboxes por cada bloque horario de la sesión (todos seleccionados por defecto), recalcular automáticamente el monto proporcional y actualizar la nota sugerida con el rango real dictado.
- **Estabilidad de navegación y caché de sesión**:
  - Desactivar `partialPrefetching` en `next.config.ts` y desactivar `prefetch={false}` en los enlaces de rutas autenticadas de la barra superior.
  - Invalidar caché de layout (`revalidatePath("/", "layout")`) en `signOut()` y en el callback de autenticación.
  - Reemplazar el overlay `fixed inset-0` dentro del `<header>` con `backdrop-blur` por detección de clic externo en `document` y cierre automático al cambiar `usePathname()`.

## Impact
- Affected specs: `student-lifecycle` (new), `partial-session-attendance` (new), `ui-theme-and-navigation` (added requirement).
- Affected code: `next.config.ts`, `src/app/auth/actions.ts`, `src/app/auth/callback/route.ts`, `src/components/app-navbar-client.tsx`, `src/app/admin/alumnos/*`, `src/app/admin/horarios/*`, `src/types/database.types.ts`.
