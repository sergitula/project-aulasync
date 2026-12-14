## ADDED Requirements

### Requirement: Antelación unificada en minutos con traducción en horas, rango manual configurable y confirmación previa
El sistema SHALL permitir configurar la antelación de recordatorios en **minutos** mostrando su equivalencia en horas en tiempo real tanto en Configuración Global como en Notificaciones, SHALL ofrecer un envío manual con rango personalizable en minutos/horas, y SHALL exigir confirmación mediante `ConfirmModal` antes de disparar cualquier correo de recordatorio (individual o por rango).

#### Scenario: Docente envía recordatorios con rango personalizado tras confirmar
- **WHEN** el Administrador ingresa un rango en minutos (ej. 240 min = 4 horas) o presiona "Enviar recordatorio" sobre una reserva individual
- **THEN** el sistema muestra la equivalencia en horas y abre un `ConfirmModal` detallando el alcance antes de despachar correos reales
