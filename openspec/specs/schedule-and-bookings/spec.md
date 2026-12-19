# schedule-and-bookings Specification

## Purpose

TBD - created by archiving change ux-scroll-loading-admin-role-and-template-cleanup. Update Purpose after archive.

## Requirements

### Requirement: Validación de rango de fechas y vaciado completo de plantilla semanal
En `/admin/horarios`, el selector de rango SHALL impedir elegir una fecha de fin menor a la fecha de inicio, y la pestaña `Plantilla semanal` SHALL incluir una acción confirmada para vaciar toda la plantilla.

#### Scenario: Selección de fecha fin menor a fecha inicio
- **WHEN** el docente selecciona una `Fecha desde` en Acciones por rango
- **THEN** el campo `Fecha hasta` establece `min` igual a `Fecha desde`, se autoajusta si era menor, y el servidor rechaza rangos invertidos.

#### Scenario: Vaciar plantilla semanal completa
- **WHEN** el docente hace clic en "Vaciar plantilla completa" y confirma en el modal
- **THEN** se eliminan todas las franjas de `schedule_templates` y se actualiza la vista.
