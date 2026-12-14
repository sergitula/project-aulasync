# student-lifecycle Specification

## Purpose

TBD - created by archiving change student-lifecycle-partial-attendance-and-nav-fix. Update Purpose after archive.

## Requirements

### Requirement: Ciclo de vida de alumnos, indicador de inactividad y baja segura
El sistema SHALL mostrar el período de inactividad de cada alumno en `/admin/alumnos` en función de su última actividad (última reserva/clase, último pago o fecha de alta), ofrecer filtros por estado de actividad, permitir la **eliminación definitiva** (con doble confirmación) únicamente a alumnos sin clases dictadas ni movimientos en Cuenta Corriente, y ofrecer **Dar de baja / Reactivar** (`is_active`) para alumnos con historial contable preservando el Libro Mayor y los reportes Excel.

#### Scenario: Docente elimina un alumno manual sin historial
- **WHEN** el Administrador selecciona eliminar un alumno sin clases dictadas ni movimientos en `ledger_entries` y confirma la doble advertencia
- **THEN** el sistema elimina definitivamente la ficha del alumno y cancela cualquier reserva pendiente sin alterar el Libro Mayor

#### Scenario: Docente da de baja a un alumno con historial contable
- **WHEN** el Administrador da de baja a un alumno que posee clases dictadas o pagos registrados
- **THEN** el alumno pasa a estado inactivo (`is_active = false`), deja de aparecer en el padrón activo y en los selectores de agenda, conserva intacta su cuenta corriente y puede ser reactivado posteriormente
