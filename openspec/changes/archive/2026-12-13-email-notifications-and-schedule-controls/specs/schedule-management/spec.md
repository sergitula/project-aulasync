# Spec Delta: schedule-management

## MODIFIED Requirements

### Requirement: Gestión y bloqueo de franjas puntuales
El sistema SHALL permitir al Administrador crear una franja puntual, ajustar la modalidad de cupo de una franja específica, bloquear una franja o un rango horario completo (notificando por correo a los alumnos con reserva activa), eliminar turnos vacíos por rango de fechas (múltiples días) y eliminar forzadamente una franja con alumnos inscriptos bajo advertencia explícita y doble confirmación (salvo que tenga clases dictadas o vinculadas a cuenta corriente).

#### Scenario: Bloqueo de un rango horario con alumnos inscriptos
- **WHEN** el Administrador bloquea una fecha y rango horario (por ejemplo, 15:00 a 18:00)
- **THEN** todas las franjas dentro del rango pasan a `is_blocked = true`, únicamente las reservas activas (`booked` o `confirmed`) de esas franjas pasan a `cancelled_by_admin` con `cancelled_at`, se envían los correos de suspensión con horarios alternativos a los alumnos afectados y se informa el resumen al docente

#### Scenario: Eliminación segura de turnos creados por error
- **WHEN** el Administrador selecciona una fecha de inicio, una fecha de fin (por ejemplo, 7 días) y opcionalmente un rango horario para eliminar turnos vacíos
- **THEN** el sistema elimina físicamente todas las franjas sin reservas dentro de ese rango de fechas y conserva intactas las que tengan reservas registradas

#### Scenario: Eliminación forzada de un turno con alumnos inscriptos bajo advertencia
- **WHEN** el Administrador solicita eliminar una franja que tiene alumnos con reserva activa (no dictada) y confirma explícitamente tras leer la advertencia de que se omitirá la notificación por correo
- **THEN** el sistema elimina las reservas pendientes de esa franja y la franja misma sin enviar correo de suspensión

#### Scenario: Protección de turnos con clases dictadas
- **WHEN** el Administrador intenta eliminar forzadamente una franja que contiene una clase marcada como `taught` o referenciada en `ledger_entries`
- **THEN** el sistema rechaza la eliminación para preservar la integridad de la cuenta corriente
