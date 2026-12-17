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

### Requirement: Edición de correo electrónico restringida a alumnos manuales
El sistema SHALL permitir al Administrador editar el correo electrónico de un alumno en `/admin/alumnos` únicamente cuando su ficha sea manual (`auth_user_id IS NULL`), validando formato y unicidad; cuando el alumno esté vinculado a Google (`auth_user_id IS NOT NULL`), el correo SHALL mostrarse como solo lectura y cualquier intento de modificación en el servidor deberá ser ignorado.

#### Scenario: Docente edita el correo de un alumno manual pero no de uno vinculado a Google
- **WHEN** el Administrador abre "Editar datos" en `/admin/alumnos` para un alumno Manual y luego para un alumno con Google
- **THEN** puede modificar y guardar el correo del alumno Manual, mientras que el correo del alumno con Google figura deshabilitado como solo lectura

### Requirement: Campo privado de Nivel y Notas docentes en el padrón de alumnos
El sistema SHALL permitir al Administrador registrar y editar un campo opcional `teacher_notes` (*Nivel / Notas privadas*) en `/admin/alumnos`, visible únicamente en el panel docente y exportable en el Reporte Integral de Excel.

#### Scenario: Docente guarda notas pedagógicas en la ficha de un alumno
- **WHEN** el Administrador edita un alumno en `/admin/alumnos` y agrega texto en "Nivel / Notas privadas"
- **THEN** el dato se guarda en `profiles.teacher_notes`, se muestra solo en el panel docente y aparece en la columna de notas del Reporte Integral

### Requirement: Habilitación docente obligatoria para reservar turnos online
El sistema SHALL registrar a los nuevos alumnos con Google en estado `Pendiente de alta` (`can_book = false`), impidiéndoles reservar turnos en UI y PostgreSQL hasta que el Administrador los habilite desde `/admin/alumnos` (o automáticamente al crear un alumno manual o dictar su primera clase).

#### Scenario: Alumno nuevo con Google intenta reservar antes del alta docente
- **WHEN** un alumno recién registrado con Google completa su Onboarding e ingresa a `/horarios` antes de que el docente lo habilite
- **THEN** visualiza la disponibilidad en modo solo lectura junto a un aviso claro indicando que requiere el alta del docente, y no puede reservar hasta que el Administrador presione "Habilitar reservas" en `/admin/alumnos`
