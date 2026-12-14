## ADDED Requirements

### Requirement: Modal de confirmación reutilizable para acciones críticas
El sistema SHALL utilizar un componente `ConfirmModal` reutilizable (compatible con Modo Oscuro y Modo Claro, cierre por `Escape` y variantes semánticas) para confirmar acciones destructivas o sensibles, incluyendo la cancelación de reservas por parte de alumnos en `/horarios` y `/mis-clases`, las acciones de asistencia y limpieza en `/admin/horarios`, bajas/eliminaciones en `/admin/alumnos`, anulaciones/reseteos en `/admin/cuenta-corriente` y eliminación de tarifas en `/admin/precios`.

#### Scenario: Alumno intenta cancelar una reserva desde /horarios
- **WHEN** un alumno hace clic en "Cancelar reserva" en `/horarios` o `/mis-clases`
- **THEN** se abre el `ConfirmModal` detallando la reserva y solo se ejecuta la cancelación si el usuario confirma explícitamente
