# Tasks

## 1. Migración de funciones RPC y restricciones en Supabase (vía Supabase MCP)

- [x] 1.1 Aplicar la migración `schedule_rpc_and_constraints` en Supabase (`eivpfrshtylstydlxrpy`) agregando el índice único `schedule_slots_unique_datetime` sobre `(slot_date, start_time, end_time)` y las funciones RPC con `SET search_path = ''`: `get_public_schedule_availability`, `book_slot`, `admin_add_booking`, `cancel_own_booking` y `admin_block_slot`, con grants mínimos por rol (`anon`/`authenticated`). Verificar ejecución exitosa y consultar `get_advisors` (`security` y `performance`).
- [x] 1.2 Regenerar `src/types/database.types.ts` mediante `generate_typescript_types` para incluir las nuevas firmas RPC y verificar con `npx tsc --noEmit`.

## 2. Navegación compartida y Panel Docente de Materias y Alumnos

- [x] 2.1 Crear el componente de navegación compartida `src/components/app-navbar.tsx` adaptado al rol activo (Invitado, Alumno, Administrador) e integrarlo en `/`, `/perfil` y las nuevas rutas. Verificar con `npm run lint`.
- [x] 2.2 Implementar `/admin/materias` (`page.tsx` + `actions.ts` + componentes cliente) para crear materias, renombrar y activar/desactivar materias en `public.subjects`. Verificar con `npx tsc --noEmit`.
- [x] 2.3 Implementar `/admin/alumnos` (`page.tsx` + `actions.ts` + componentes cliente) para listar y buscar alumnos (mostrando estado Google vs Manual), crear alumnos manualmente ("de imprevisto" con correo opcional) y editar Nombre real, Apellido y WhatsApp de cualquier alumno. Verificar con `npx tsc --noEmit`.

## 3. Panel Docente de Horarios, Plantilla Semanal, Cupos y Excepciones

- [x] 3.1 Implementar las Server Actions de horarios en `src/app/admin/horarios/actions.ts`: actualizar `app_settings` (cupo global, zona horaria, moneda), CRUD de `schedule_templates`, generador de `schedule_slots` por rango de fechas (sin duplicados), alta de franja puntual, ajuste de cupo por franja, bloqueo/desbloqueo (`admin_block_slot`) e incorporación manual por excepción (`admin_add_booking`). Verificar con `npx tsc --noEmit`.
- [x] 3.2 Implementar la interfaz `/admin/horarios` (`page.tsx` + componentes cliente) organizando Configuración global, Plantilla semanal + generador y Agenda de franjas con detalle de inscriptos, badge de excepción manual y acciones rápidas, y actualizar `/admin` (`page.tsx`) como dashboard con resumen y accesos directos. Verificar con `npm run lint`.

## 4. Grilla Pública de Disponibilidad, Reservas y "Mis Clases"

- [x] 4.1 Implementar `/horarios` (`page.tsx` + `actions.ts` + componentes cliente) consumiendo `get_public_schedule_availability` (sin exponer datos personales de otros alumnos), con filtros por turno (Mañana/Tarde), estado de cada franja, formulario de reserva (`book_slot`) y botón "Unirme a este grupo" cuando una franja estricta admite compartir grupo/materia/tema. Verificar con `npx tsc --noEmit`.
- [x] 4.2 Implementar `/mis-clases` (`page.tsx` + `actions.ts` + componentes cliente) para que el alumno vea sus turnos próximos e históricos y pueda cancelar turnos futuros activos (`cancel_own_booking`), actualizando también `/` con enlace directo a `/horarios` y `/mis-clases`. Verificar con `npm run lint` y `npm run build`.

## 5. Refinamiento: Creador por Jornada y Reservas Multi-Bloque (Duración Flexible)

- [x] 5.1 Aplicar la migración `multi_block_sessions_and_template_unique` en Supabase agregando `session_group_id` a `bookings`, índice único en `schedule_templates(day_of_week, start_time, end_time)` y funciones RPC `book_consecutive_slots`, `admin_add_consecutive_bookings` y `cancel_own_booking_session`, y regenerar `src/types/database.types.ts`.
- [x] 5.2 Actualizar `/admin/horarios` con el Creador por Jornada (múltiples días + rango horario + bloques de 30/60 min + borrado por día) y soporte de duración multi-bloque al inscribir un alumno manualmente.
- [x] 5.3 Actualizar `/horarios` para permitir elegir duración flexible (bloques contiguos disponibles) y `/mis-clases` para agrupar y cancelar sesiones completas por `session_group_id`. Verificar con `npx tsc --noEmit`, `npm run lint` y `npm run build`.
- [x] 5.4 Agregar RPCs `book_consecutive_slots_multi` (múltiples materias por sesión), `admin_block_slots_range` (bloqueo por rango horario) y `admin_delete_empty_slots_range` (eliminación segura de turnos vacíos), y regenerar `src/types/database.types.ts`.
- [x] 5.5 Incorporar en `/admin/horarios` el bloqueo por rango horario y eliminación segura de turnos vacíos, y en `/horarios` el selector `[ Vista Lista | Vista Tabla ]` más la opción de dividir materias por tramo en reservas de 1 hora o más. Verificar con `npx tsc --noEmit`, `npm run lint` y `npm run build`.

## 6. Verificación manual con el usuario

- [x] 6.1 Verificar junto al usuario en `localhost:3000`: carga rápida por jornada en `/admin/horarios`, generación de bloques de 30 min, reserva multi-bloque (ej. 1 h 30) en `/horarios`, cancelación de sesión completa en `/mis-clases` y vista anónima como Invitado sin datos personales.

## Workflow follow-up

- Una vez aprobada e implementada la totalidad de las tareas, archivar el cambio `schedule-capacity-bookings` con OpenSpec.
- Tests automatizados diferidos para la etapa final del proyecto según preferencia del usuario.
