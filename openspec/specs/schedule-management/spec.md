# schedule-management Specification

## Purpose

Definir la administración de la configuración global de cupos, la plantilla semanal recurrente de turnos (mañana y tarde), la generación de franjas horarias concretas por fecha y el bloqueo o deshabilitación de turnos.

## Requirements

### Requirement: Configuración global de modalidad de cupos
El sistema SHALL permitir al Administrador configurar en `app_settings` la modalidad de cupo por defecto (`strict` para regla "Cambio de Chip" o `mixed` para cupo mixto), el límite numérico de cupo mixto por defecto, la zona horaria y la moneda.

#### Scenario: Docente cambia la modalidad global a cupo mixto
- **WHEN** el Administrador actualiza la configuración global a modalidad `mixed` con capacidad máxima 3 y guarda
- **THEN** todas las franjas sin sobrescritura individual pasan a evaluar un cupo mixto de hasta 3 alumnos simultáneos

### Requirement: Plantilla semanal recurrente y generación de franjas
El sistema SHALL permitir al Administrador definir jornadas recurrentes seleccionando múltiples días de la semana, rango horario (turno mañana o tarde) y duración de bloque base (por ejemplo, 30 o 60 minutos) para crear automáticamente los bloques en `schedule_templates` sin duplicados, así como quitar bloques individuales o un día completo y generar franjas concretas para un rango de fechas.

#### Scenario: Carga rápida por jornada en múltiples días
- **WHEN** el Administrador selecciona Lunes a Viernes, rango 09:00 a 12:00 (turno mañana) y bloques de 30 minutos
- **THEN** el sistema crea automáticamente los 6 bloques de 30 minutos por cada día seleccionado en `schedule_templates` sin duplicar bloques ya existentes

#### Scenario: Generación de franjas para las próximas semanas
- **WHEN** el Administrador ejecuta la generación de franjas desde su plantilla semanal activa para un rango de fechas
- **THEN** el sistema crea las franjas correspondientes en `schedule_slots` omitiendo las combinaciones fecha/hora ya existentes y muestra cuántas franjas nuevas fueron creadas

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

### Requirement: Modificación masiva de modalidad de cupo por rango de fechas y horas
El sistema SHALL permitir al Administrador actualizar la modalidad de cupo (`Heredar global`, `Estricta` o `Mixta` con cupo máximo configurable) para todas las franjas comprendidas dentro de un rango de fechas (`Fecha desde`–`Fecha hasta`) y rango horario (`Desde hora`–`Hasta hora`) desde `/admin/horarios`.

#### Scenario: Docente configura toda la tarde de una semana en modalidad Mixta
- **WHEN** el Administrador selecciona un rango de fechas y el horario de tarde, elige Modalidad Mixta con cupo 3 y presiona "Aplicar cupo al rango"
- **THEN** todas las franjas comprendidas en ese rango se actualizan a Modalidad Mixta con cupo máximo 3
