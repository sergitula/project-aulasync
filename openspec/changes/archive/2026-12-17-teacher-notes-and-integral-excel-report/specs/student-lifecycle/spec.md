## ADDED Requirements

### Requirement: Campo privado de Nivel y Notas docentes en el padrón de alumnos
El sistema SHALL permitir al Administrador registrar y editar un campo opcional `teacher_notes` (*Nivel / Notas privadas*) en `/admin/alumnos`, visible únicamente en el panel docente y exportable en el Reporte Integral de Excel.

#### Scenario: Docente guarda notas pedagógicas en la ficha de un alumno
- **WHEN** el Administrador edita un alumno en `/admin/alumnos` y agrega texto en "Nivel / Notas privadas"
- **THEN** el dato se guarda en `profiles.teacher_notes`, se muestra solo en el panel docente y aparece en la columna de notas del Reporte Integral
