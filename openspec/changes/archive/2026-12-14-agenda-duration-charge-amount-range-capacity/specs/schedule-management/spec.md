## ADDED Requirements

### Requirement: Modificación masiva de modalidad de cupo por rango de fechas y horas
El sistema SHALL permitir al Administrador actualizar la modalidad de cupo (`Heredar global`, `Estricta` o `Mixta` con cupo máximo configurable) para todas las franjas comprendidas dentro de un rango de fechas (`Fecha desde`–`Fecha hasta`) y rango horario (`Desde hora`–`Hasta hora`) desde `/admin/horarios`.

#### Scenario: Docente configura toda la tarde de una semana en modalidad Mixta
- **WHEN** el Administrador selecciona un rango de fechas y el horario de tarde, elige Modalidad Mixta con cupo 3 y presiona "Aplicar cupo al rango"
- **THEN** todas las franjas comprendidas en ese rango se actualizan a Modalidad Mixta con cupo máximo 3
