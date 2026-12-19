# parent-guardian-links Specification

## Purpose

TBD - created by archiving change parent-guardian-student-links. Update Purpose after archive.

## Requirements

### Requirement: Vinculación docente de cuentas Padre/Tutor con Alumnos
El docente SHALL poder vincular en `/admin/alumnos` una cuenta registrada como padre/madre/tutor de uno o más alumnos, y desvincularla en cualquier momento.

#### Scenario: Docente vincula un padre a un alumno
- **WHEN** el docente selecciona un usuario en `/admin/alumnos`, elige "Vincular como Padre/Tutor de..." y selecciona al alumno
- **THEN** se registra el vínculo en `parent_student_links` y el padrón muestra la etiqueta "Padre / Tutor de <Alumno>".

### Requirement: Acceso y operación del Padre/Tutor sobre la cuenta del alumno vinculado
Un usuario vinculado en `parent_student_links` SHALL poder consultar horarios, reservar y cancelar turnos a nombre del alumno vinculado, ver sus clases en `/mis-clases` y consultar su saldo y movimientos en `/mi-cuenta`, bajo control RLS estricto.

#### Scenario: Padre vinculado consulta cuenta corriente y reserva un turno para su hijo
- **WHEN** un padre vinculado a un alumno habilitado accede a `/horarios`, `/mis-clases` o `/mi-cuenta`
- **THEN** el sistema muestra claramente el nombre del alumno gestionado (con selector si tiene más de un hijo), permite reservar y cancelar turnos a nombre del alumno y muestra su saldo y movimientos reales.
