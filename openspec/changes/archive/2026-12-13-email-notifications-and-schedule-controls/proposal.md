# Proposal

## Why

Con el sistema de horarios, cupos y reservas multi-bloque operativo en el Cambio #2, AulaSync necesita activar el canal de comunicación automática **100% por correo electrónico** (confirmaciones previas de asistencia con liberación instantánea de cupo y avisos automáticos de suspensión con horarios alternativos) y sumar controles rápidos solicitados sobre la grilla de horarios y la agenda docente.

## What Changes

- **Notificaciones 100% por Correo Electrónico (Node.js — Resend o Nodemailer)**:
  - Servicio transaccional de correo configurable por variables de entorno (`RESEND_API_KEY` o SMTP con Nodemailer) con modo seguro de registro/vista previa local si aún no se cargaron credenciales.
  - **Recordatorio de confirmación configurable** (por defecto `confirmation_lead_minutes = 120` min antes del inicio de cada sesión, 1 correo por `session_group_id`) con dos botones directos sin requerir login: **"Confirmo asistencia"** y **"No puedo asistir"**.
  - **Liberación instantánea de cupo**: al elegir **"No puedo asistir"** desde el correo, el sistema cancela todos los bloques de esa sesión (`cancelled_by_student`) y libera los cupos al instante en la grilla pública.
  - **Aviso automático por suspensión de turno**: al bloquear una franja o un rango horario con alumnos inscriptos, el sistema envía automáticamente un correo a cada alumno afectado informando la suspensión e incluyendo enlaces directos a los próximos horarios disponibles en `/horarios`.
  - Endpoint protegido (`/api/cron/send-confirmations`) para ejecución automática periódica + acción manual desde `/admin/horarios` para disparar recordatorios pendientes.
  - Registro de auditoría en `notification_logs` (solo visible para el docente) para trazabilidad de correos enviados o fallidos.
- **Mejoras de control sobre horarios y agenda**:
  - **Cancelación directa desde `/horarios`**: el alumno puede cancelar su propia reserva directamente desde la grilla pública (tanto en Vista Lista como en Vista Tabla) sin tener que navegar a `/mis-clases`.
  - **Eliminación por rango de fechas en `/admin/horarios`**: posibilidad de eliminar turnos en un rango de varios días (`Desde fecha` → `Hasta fecha`, opcionalmente filtrado por horario) de forma simétrica al generador semanal.
  - **Eliminación forzada de turno con alumnos inscriptos (con advertencia explícita)**: opción protegida con doble confirmación para eliminar turnos que tengan reservas pendientes (advirtiendo que omite el envío de correo de suspensión y borra las reservas), bloqueando únicamente la eliminación de turnos con clases ya marcadas como `"Dictada"` o vinculadas a cuenta corriente.

## Capabilities

### New Capabilities
- `email-notifications`: Servicio transaccional de correo electrónico en Node.js (Resend/Nodemailer), envío de recordatorios de confirmación con botones directos ("Confirmo asistencia" / "No puedo asistir") y liberación instantánea de cupo, avisos automáticos de suspensión con horarios alternativos y registro de auditoría en `notification_logs`.

### Modified Capabilities
- `schedule-management`: Extiende la gestión de franjas para soportar eliminación por rango de fechas (múltiples días) y eliminación forzada con doble advertencia de turnos con alumnos inscriptos (preservando turnos con clases dictadas/cargos).
- `slot-booking-and-capacity`: Extiende la cancelación de reservas del alumno para permitir cancelar su propia sesión directamente desde `/horarios` además de `/mis-clases`.

## Impact

- **Base de datos (Supabase MCP)**: Nueva tabla `public.notification_logs` (con RLS solo `admin`), RPC pública segura para resolver acciones de confirmación/cancelación por `confirmation_token` (`respond_booking_confirmation`), actualización de `admin_block_slots_range` / `admin_block_slot` para devolver correos afectados, y nuevas RPCs `admin_delete_slots_by_date_range` y `admin_force_delete_slot`.
- **Código Next.js (`src/`)**: `src/lib/email/mailer.ts` y plantillas HTML, Route Handlers `/api/confirmaciones/[token]` y `/api/cron/send-confirmations`, página de respuesta amigable `/confirmacion/[token]`, mejoras en `/horarios` y `/admin/horarios`.
- **Dependencias**: `resend` y/o `nodemailer` (más `@types/nodemailer` si se usa Nodemailer).
- **WhatsApp**: Se mantiene estrictamente fuera de alcance como extensión futura; 100% de las notificaciones salen por correo electrónico.
