# Spec Delta: schedule-and-bookings

## ADDED Requirements

### Requirement: Eliminación completa de reserva de un alumno desde la Agenda docente
El docente SHALL poder quitar/eliminar a un alumno de un turno desde `/admin/horarios` (tanto en Vista Lista como en el detalle de Vista Tabla), borrando todos los bloques activos de esa sesión (`session_group_id`) tras confirmación en un modal.

#### Scenario: Docente quita un alumno de un turno
- **WHEN** el docente hace clic en "Quitar del turno" en una reserva activa y confirma en `ConfirmModal`
- **THEN** se eliminan todos los bloques activos de esa `session_group_id`, liberando el horario al instante sin generar cargos en cuenta corriente.

### Requirement: Notificaciones opcionales por inscripción o baja manual del docente
Por defecto, inscribir manualmente o quitar a un alumno de un turno SHALL NOT enviar correos al alumno; el docente SHALL poder activar independientemente cualquiera de ambos avisos (o ambos) desde `/admin/configuracion`.

#### Scenario: Switches desactivados por defecto y activables de forma independiente
- **WHEN** el docente accede a `/admin/configuracion` en la pestaña "Notificaciones a alumnos"
- **THEN** visualiza dos casillas independientes ("Notificar al inscribir manualmente" y "Notificar al quitar de un turno"), desactivadas por defecto, cuya configuración controla el envío de correos al ejecutar dichas acciones.
