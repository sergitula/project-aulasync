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
