# schedule-and-bookings Specification

## Purpose

TBD - created by archiving change ux-scroll-loading-admin-role-and-template-cleanup. Update Purpose after archive.

## Requirements

### Requirement: Validación de rango de fechas y vaciado completo de plantilla semanal
En `/admin/horarios`, el selector de rango SHALL impedir elegir fechas anteriores a hoy en `Fecha desde` o una fecha de fin menor a la fecha de inicio, y la pestaña `Plantilla semanal` SHALL mantener alineado el generador de franjas con la acción confirmada de vaciado completo separada en la barra superior.

#### Scenario: Selección de fecha fin menor a fecha inicio
- **WHEN** el docente selecciona una `Fecha desde` en Acciones por rango
- **THEN** el campo `Fecha hasta` establece `min` igual a `Fecha desde`, se autoajusta si era menor, y el servidor rechaza rangos invertidos.

#### Scenario: Selección de fecha anterior a hoy
- **WHEN** el docente abre los selectores de fecha en Acciones por rango o franja puntual
- **THEN** `Fecha desde` establece `min` igual a `todayIso` para evitar selecciones accidentales en el pasado.

#### Scenario: Vaciar plantilla semanal completa
- **WHEN** el docente hace clic en "Vaciar plantilla completa" y confirma en el modal
- **THEN** se eliminan todas las franjas de `schedule_templates` y se actualiza la vista.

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

### Requirement: Filtro de turnos con reservas y sin reservas en Agenda docente
La barra de filtros de `/admin/horarios` SHALL incluir un selector `Todos | Con reservas | Sin reservas` que filtre dinámicamente tanto la Vista Lista como la Vista Tabla y actualice el contador visible de la pestaña.

#### Scenario: Docente filtra únicamente turnos con reservas
- **WHEN** el docente selecciona "Con reservas" en `/admin/horarios`
- **THEN** tanto en Vista Lista como en Vista Tabla se muestran únicamente las franjas que contienen reservas, ocultando las franjas vacías.
