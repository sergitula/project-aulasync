# Spec: schedule-management

## Purpose

Definir la administración de la configuración global de cupos, la plantilla semanal recurrente de turnos (mañana y tarde), la generación de franjas horarias concretas por fecha y el bloqueo o deshabilitación de turnos.

## ADDED Requirements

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
El sistema SHALL permitir al Administrador crear una franja puntual, ajustar la modalidad de cupo de una franja específica, bloquear una franja o un rango horario completo (por ejemplo, toda una tarde o varias horas consecutivas) marcando como `cancelled_by_admin` solo las reservas activas incluidas en ese rango, y eliminar físicamente turnos creados por error únicamente cuando no posean reservas ni historial asociado.

#### Scenario: Bloqueo de un rango horario con alumnos inscriptos
- **WHEN** el Administrador bloquea una fecha y rango horario (por ejemplo, 15:00 a 18:00)
- **THEN** todas las franjas dentro del rango pasan a `is_blocked = true`, únicamente las reservas activas (`booked` o `confirmed`) de esas franjas pasan a `cancelled_by_admin` con `cancelled_at`, y se informa cuántos turnos fueron bloqueados y cuántas reservas afectadas

#### Scenario: Eliminación segura de turnos creados por error
- **WHEN** el Administrador elimina una franja individual o un rango de franjas que no tiene reservas ni historial asociado
- **THEN** esas franjas vacías se eliminan físicamente de `schedule_slots`, preservando intactas cualquier franja que ya tenga reservas registradas
