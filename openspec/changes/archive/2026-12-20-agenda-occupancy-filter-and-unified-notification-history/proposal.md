# Proposal: Filtro Con/Sin reservas en Agenda y pestaña dedicada de Historial de notificaciones

## Why
- En `/admin/horarios` (Agenda), cuando hay muchas franjas libres cuesta ubicar rápidamente qué horarios tienen alumnos inscriptos o qué huecos siguen libres, tanto en Vista Lista como en Vista Tabla.
- En `/admin/configuracion`, el historial de correos estaba incrustado dentro de "Notificaciones a alumnos", y los avisos enviados al docente o por inscripción/baja manual no se registraban en `notification_logs`.

## What Changes
1. **Filtro de ocupación en `/admin/horarios`**: agregar selector `Todos | Con reservas | Sin reservas` junto a `Todos | Mañana | Tarde`, aplicado sobre `visibleSlots` para funcionar en Vista Lista, Vista Tabla y el contador de pestaña.
2. **Registro unificado en `notification_logs`**: guardar también los envíos de `teacher_booking_change`, `teacher_class_reminder`, `admin_added_booking` y `admin_removed_booking` (0 cambios de esquema SQL).
3. **4ta pestaña `Historial de notificaciones` en `/admin/configuracion`**: mover el historial a la derecha de `Configuración global` con filtros por Destinatario (`Todos / Alumnos / Docente`), Tipo de aviso, Estado (`Todos / Enviados / Con error`), buscador y `Limpiar historial`.

## Impact
- 0 cambios de base de datos.
- `src/app/admin/horarios/schedule-admin-client.tsx`, `actions.ts`
- `src/lib/email/teacher-notifications.ts`
- `src/app/admin/configuracion/page.tsx`, `config-client.tsx`
