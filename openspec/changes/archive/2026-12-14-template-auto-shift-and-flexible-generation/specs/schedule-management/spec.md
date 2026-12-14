## ADDED Requirements

### Requirement: Deducción automática de turno 24h y generación flexible con confirmación
El sistema SHALL determinar automáticamente el turno (`Mañana` para inicios anteriores a `13:00` y `Tarde` desde `13:00` en adelante) bloqueando la edición manual del campo Turno con actualización dinámica en la interfaz, SHALL permitir generar franjas desde la plantilla indicando una cantidad flexible de días (`1` a `60`) con atajos rápidos y vista previa de fechas, y SHALL solicitar confirmación mediante `ConfirmModal` antes de crear las franjas.

#### Scenario: Docente configura una jornada y genera 10 días desde la plantilla
- **WHEN** el Administrador cambia la hora de inicio a `15:00` en la plantilla semanal, elige `10` días para generar franjas y presiona "Generar franjas"
- **THEN** el campo Turno bloqueado cambia automáticamente a `Tarde`, se muestra el rango de fechas exacto de los 10 días y se abre el `ConfirmModal` antes de crear los turnos
