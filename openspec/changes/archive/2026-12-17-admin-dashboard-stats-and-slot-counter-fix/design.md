# Design: admin-dashboard-stats-and-slot-counter-fix

- En `src/app/admin/horarios/schedule-admin-client.tsx`, reemplazar `slots.length` por `visibleSlots.length` en la pestaña `Agenda de turnos`.
- En `src/app/admin/page.tsx` (Server Component con `await connection()` y `requireAdmin()`):
  - Obtener `todayIso`, `nowTimeShort`, `weekIso` (`+7 días`), `monthStartIso` (`YYYY-MM-01`) usando `effectiveSettings.timezone`.
  - Consultar en paralelo: `profiles` (alumnos activos), `subjects` (activas), `schedule_slots` (próximos 7 días no bloqueados para horas reales excluyendo pasadas de hoy), `bookings` relevantes (activas `booked`/`confirmed` con su `slot`, `student`, `subject` + `taught` del mes en curso), y `ledger_entries` (para ingresos del mes actual y saldo deudor por alumno).
  - Agrupar sesiones por `session_group_id` para calcular rangos horarios completos, duración en horas, clases de hoy, próximas 5 clases y clases pasadas sin cerrar.
  - Renderizar con el mismo diseño responsivo (compatible con 375px, Modo Oscuro y Modo Claro).
