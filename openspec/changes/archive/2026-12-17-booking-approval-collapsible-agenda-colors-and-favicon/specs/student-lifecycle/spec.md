## ADDED Requirements

### Requirement: Habilitación docente obligatoria para reservar turnos online
El sistema SHALL registrar a los nuevos alumnos con Google en estado `Pendiente de alta` (`can_book = false`), impidiéndoles reservar turnos en UI y PostgreSQL hasta que el Administrador los habilite desde `/admin/alumnos` (o automáticamente al crear un alumno manual o dictar su primera clase).

#### Scenario: Alumno nuevo con Google intenta reservar antes del alta docente
- **WHEN** un alumno recién registrado con Google completa su Onboarding e ingresa a `/horarios` antes de que el docente lo habilite
- **THEN** visualiza la disponibilidad en modo solo lectura junto a un aviso claro indicando que requiere el alta del docente, y no puede reservar hasta que el Administrador presione "Habilitar reservas" en `/admin/alumnos`
