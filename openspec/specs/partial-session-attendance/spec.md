# partial-session-attendance Specification

## Purpose

TBD - created by archiving change student-lifecycle-partial-attendance-and-nav-fix. Update Purpose after archive.

## Requirements

### Requirement: Marcado parcial de clases dictadas en sesiones multibloque
El sistema SHALL permitir al Administrador seleccionar qué bloques horarios específicos de una reserva multibloque fueron efectivamente dictados al presionar **Marcar Dictada**, recalculando automáticamente el monto sugerido de forma proporcional a los minutos seleccionados (manteniéndolo editable), marcando únicamente los bloques elegidos como `taught` y pasando los bloques no asistidos de la misma sesión a `not_taught` sin cargo y liberando su cupo si aún son futuros.

#### Scenario: Alumno asiste parcialmente a una reserva de 2 horas
- **WHEN** un alumno reservó 4 bloques consecutivos (2 horas) pero el docente selecciona únicamente los 2 primeros bloques (1 hora) en el formulario de **Marcar Dictada**
- **THEN** el monto sugerido se recalcula automáticamente al valor de 1 hora, esos 2 bloques pasan a estado `taught` generando un único cargo en Cuenta Corriente, y los 2 bloques restantes pasan a estado `not_taught` sin cargo

### Requirement: Confirmación previa y reversión atómica de clases dictadas o no dictadas
El sistema SHALL solicitar confirmación mediante `ConfirmModal` antes de registrar una clase como `Dictada` (mostrando el monto formateado destacado) o `No dictada`, y SHALL ofrecer una acción **Revertir estado** en `/admin/horarios` que devuelva la sesión a estado `confirmed` eliminando automáticamente el cargo contable asociado en `ledger_entries` cuando correspondía a una clase `Dictada`.

#### Scenario: Docente revierte una clase marcada como Dictada con monto erróneo
- **WHEN** el Administrador presiona "Revertir" sobre una clase previamente marcada como `Dictada` y confirma en el `ConfirmModal`
- **THEN** los bloques de la sesión vuelven a estado `confirmed`, el cargo asociado en `ledger_entries` se elimina automáticamente y el docente puede volver a marcarla con el monto correcto
