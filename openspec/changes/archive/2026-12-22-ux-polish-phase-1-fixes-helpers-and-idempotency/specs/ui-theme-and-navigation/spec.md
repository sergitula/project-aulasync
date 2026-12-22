## ADDED Requirements

### Requirement: Idempotencia atómica en envío de recordatorios por correo
Los procesos de envío de recordatorios a alumnos (`sendPendingConfirmations`) y al docente (`sendTeacherUpcomingReminders`) SHALL reclamar atómicamente la sesión actualizando su marca de envío (`confirmation_sent_at` / `teacher_reminder_sent_at`) únicamente cuando sea `NULL` antes de invocar al proveedor SMTP/Resend, revirtiendo la marca a `NULL` si el envío falla o no existe proveedor.

#### Scenario: Ejecución concurrente del cron y del envío manual
- **WHEN** el cron automático y una acción manual se disparan simultáneamente sobre la misma sesión pendiente
- **THEN** solo la ejecución que reclama filas con `*_sent_at IS NULL` despacha el correo y la otra omite la sesión, evitando correos duplicados.

### Requirement: Consistencia de formatos `es-AR` y corrección de bugs visuales críticos (Fase 1)
La interfaz de AulaSync SHALL unificar formatos 24 h, moneda sin espacio extra tras `$`, plurales correctos y teléfonos argentinos legibles, y resolver los truncamientos y contradicciones críticas en tablas, Alumnos, Reportes y Configuración.

#### Scenario: Cabecera sin contradicciones y configuración global limpia
- **WHEN** el docente abre `/admin/configuracion` con recordatorios a alumnos en Modo Manual
- **THEN** el indicador del servicio automático se muestra a nivel general aclarando en su tooltip qué canal está automático y cuál en manual, `Antelación` se edita únicamente en *Notificaciones a alumnos*, y en *Configuración global* el campo de cupo máximo aparece únicamente al elegir modalidad `Mixta` junto a `Moneda` como selector válido.
