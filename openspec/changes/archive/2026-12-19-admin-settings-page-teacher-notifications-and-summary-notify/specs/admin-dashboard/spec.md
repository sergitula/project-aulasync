# Spec Delta: admin-dashboard

## ADDED Requirements

### Requirement: Notificación rápida con tres estados en Próximas clases
En `/admin`, cada fila del bloque "Próximas clases" SHALL distinguir los estados `Sin notificar`, `Esperando confirmación` y `Confirmado ✓`, permitiendo enviar o reenviar el recordatorio al alumno en un clic y deshabilitando el botón cuando la clase ya está confirmada.

#### Scenario: Docente notifica a un alumno desde Próximas clases
- **WHEN** el docente hace clic en "Notificar alumno" en una sesión pendiente del bloque "Próximas clases"
- **THEN** se envía el correo de confirmación, el estado visual pasa a "Esperando confirmación" y cuando el alumno confirma queda en "Confirmado ✓" con el botón deshabilitado.

### Requirement: Apartado dedicado /admin/configuracion y notificaciones al docente
La configuración global, las notificaciones a alumnos y las nuevas notificaciones al docente SHALL residir en `/admin/configuracion`, dejando `/admin/horarios` enfocado en Agenda y Plantilla semanal.

#### Scenario: Aviso instantáneo al docente y recordatorio previo configurable
- **WHEN** un alumno reserva o cancela un turno y `teacher_notify_on_booking_changes` está activo
- **THEN** el sistema envía un correo inmediato al `teacher_notification_email` configurado (destacando urgencia si es para hoy/próximas 12 h), y el endpoint `/api/cron/send-confirmations` procesa tanto recordatorios automáticos de alumnos como recordatorios previos del docente.
