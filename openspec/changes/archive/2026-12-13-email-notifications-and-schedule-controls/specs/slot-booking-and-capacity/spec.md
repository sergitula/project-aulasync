# Spec Delta: slot-booking-and-capacity

## MODIFIED Requirements

### Requirement: Consulta y cancelación de reservas del alumno
El sistema SHALL ofrecer al alumno autenticado la cancelación de sus sesiones futuras activas tanto desde `/mis-clases` como directamente desde `/horarios` (en Vista Lista y Vista Tabla), liberando todos los bloques de la sesión al instante en la grilla pública.

#### Scenario: Alumno cancela una sesión futura
- **WHEN** un alumno autenticado cancela una de sus sesiones futuras activas desde `/mis-clases`
- **THEN** todos los bloques vinculados a ese `session_group_id` pasan a estado `cancelled_by_student` con `cancelled_at` registrado y quedan disponibles inmediatamente en la grilla pública

#### Scenario: Alumno cancela por error su reserva directamente desde `/horarios`
- **WHEN** un alumno autenticado visualiza un bloque marcado como suyo (`Ya reservaste` / `Tu turno`) en `/horarios` (Vista Lista o Vista Tabla) y selecciona "Cancelar mi reserva"
- **THEN** todos los bloques de esa sesión (`session_group_id`) pasan a `cancelled_by_student` y la grilla actualiza la disponibilidad al instante sin salir de `/horarios`
