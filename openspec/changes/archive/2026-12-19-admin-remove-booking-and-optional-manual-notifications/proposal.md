# Proposal: Eliminar alumno de un turno y notificaciones opcionales por acciones manuales del docente

## Why
- El docente puede inscribir manualmente a un alumno en un turno, pero necesita también poder **quitar/eliminar toda la reserva del alumno** de ese turno (liberando los bloques consecutivos sin generar cargos).
- Por defecto, tanto la inscripción manual como la eliminación manual de un alumno de un turno **no deben enviar correo** al alumno, pero el docente debe poder activar de forma independiente cualquiera de las dos (o ambas) desde `/admin/configuracion`.

## What Changes
1. **Base de datos (100% aditiva)** + `supabase/prod-patch-change-25.sql`:
   - `public.app_settings`: `notify_student_on_admin_add boolean NOT NULL DEFAULT false` y `notify_student_on_admin_remove boolean NOT NULL DEFAULT false`.
2. **Acción "Quitar del turno" en `/admin/horarios`**:
   - Server Action `removeStudentBookingSessionByAdmin` que elimina toda la reserva (`session_group_id`) liberando los cupos al instante.
   - Botón rojo suave **`Quitar del turno`** junto a `No dictada` en cada reserva activa (Vista Lista y detalle de Vista Tabla), protegido con `ConfirmModal` que indica el rango horario completo y si se enviará o no correo al alumno.
3. **Notificaciones opcionales configurables en `/admin/configuracion`**:
   - En pestaña `Notificaciones a alumnos`, bloque dedicado con 2 switches independientes (ambos desactivados por defecto): notificar al inscribir manualmente / notificar al quitar de un turno.
   - Plantillas de correo `buildAdminAddedBookingEmail` y `buildAdminRemovedBookingEmail` + tests unitarios.

## Impact
- `supabase/prod-patch-change-25.sql`
- `src/types/database.types.ts`
- `src/lib/email/templates.ts` y `tests/unit/email-templates.test.ts`
- `src/app/admin/horarios/actions.ts`, `schedule-admin-client.tsx`, `page.tsx`
- `src/app/admin/configuracion/actions.ts`, `config-client.tsx`, `page.tsx`
