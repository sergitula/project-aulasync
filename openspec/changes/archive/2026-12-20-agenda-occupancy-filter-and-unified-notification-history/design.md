# Design: agenda-occupancy-filter-and-unified-notification-history

- `schedule-admin-client.tsx`: estado `agendaOccupancyFilter: "all" | "with_bookings" | "without_bookings"` aplicado dentro del `useMemo` de `visibleSlots` (afectando Lista, Tabla y el contador `Agenda de turnos (X)`).
- `teacher-notifications.ts` y `admin/horarios/actions.ts`: registrar en `notification_logs` los envíos de `teacher_booking_change`, `teacher_class_reminder`, `admin_added_booking` y `admin_removed_booking`.
- `configuracion/page.tsx` y `config-client.tsx`: ampliar consulta a 100 registros recientes, mover el historial fuera de la pestaña `students` hacia la nueva pestaña `history` a la derecha de `general`, con filtros cliente (destinatario, tipo, estado, texto).
