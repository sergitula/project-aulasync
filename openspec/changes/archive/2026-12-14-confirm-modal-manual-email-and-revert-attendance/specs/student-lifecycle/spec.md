## ADDED Requirements

### Requirement: Edición de correo electrónico restringida a alumnos manuales
El sistema SHALL permitir al Administrador editar el correo electrónico de un alumno en `/admin/alumnos` únicamente cuando su ficha sea manual (`auth_user_id IS NULL`), validando formato y unicidad; cuando el alumno esté vinculado a Google (`auth_user_id IS NOT NULL`), el correo SHALL mostrarse como solo lectura y cualquier intento de modificación en el servidor deberá ser ignorado.

#### Scenario: Docente edita el correo de un alumno manual pero no de uno vinculado a Google
- **WHEN** el Administrador abre "Editar datos" en `/admin/alumnos` para un alumno Manual y luego para un alumno con Google
- **THEN** puede modificar y guardar el correo del alumno Manual, mientras que el correo del alumno con Google figura deshabilitado como solo lectura
