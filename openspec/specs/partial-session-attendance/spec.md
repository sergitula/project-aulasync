# partial-session-attendance Specification

## Purpose

TBD - created by archiving change student-lifecycle-partial-attendance-and-nav-fix. Update Purpose after archive.

## Requirements

### Requirement: Marcado parcial de clases dictadas en sesiones multibloque
El sistema SHALL permitir al Administrador seleccionar qué bloques horarios específicos de una reserva multibloque fueron efectivamente dictados al presionar **Marcar Dictada**, recalculando automáticamente el monto sugerido de forma proporcional a los minutos seleccionados (manteniéndolo editable), marcando únicamente los bloques elegidos como `taught` y pasando los bloques no asistidos de la misma sesión a `not_taught` sin cargo y liberando su cupo si aún son futuros.

#### Scenario: Alumno asiste parcialmente a una reserva de 2 horas
- **WHEN** un alumno reservó 4 bloques consecutivos (2 horas) pero el docente selecciona únicamente los 2 primeros bloques (1 hora) en el formulario de **Marcar Dictada**
- **THEN** el monto sugerido se recalcula automáticamente al valor de 1 hora, esos 2 bloques pasan a estado `taught` generando un único cargo en Cuenta Corriente, y los 2 bloques restantes pasan a estado `not_taught` sin cargo
