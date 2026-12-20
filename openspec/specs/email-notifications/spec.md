# email-notifications Specification

## Purpose

Definir el sistema de notificaciones automáticas 100% por correo electrónico transaccional desde Node.js (confirmación de asistencia con botones directos, liberación instantánea de cupo y avisos de suspensión con horarios alternativos) junto con su registro de auditoría.

## Requirements

### Requirement: Alerta automática de confirmación de asistencia por correo
El sistema SHALL enviar un correo electrónico por cada sesión activa (`session_group_id`) que se encuentre dentro de la ventana de antelación configurada en `app_settings.confirmation_lead_minutes` (por defecto 120 minutos antes del inicio) y aún no haya sido notificada (`confirmation_sent_at IS NULL`), incluyendo los datos de la clase y dos botones directos: **"Confirmo asistencia"** y **"No puedo asistir"**.

#### Scenario: Envío de recordatorio de confirmación previo a la clase
- **WHEN** el proceso programado (`/api/cron/send-confirmations`) o el disparo manual del docente detecta una sesión activa cuyo inicio está dentro de la ventana configurada y el alumno tiene correo registrado
- **THEN** el sistema envía un único correo electrónico al alumno con enlaces directos de confirmación/cancelación, marca `confirmation_sent_at` en los bloques de la sesión y registra el resultado en `notification_logs`

#### Scenario: No reenviar recordatorios duplicados
- **WHEN** el proceso de recordatorios se ejecuta nuevamente antes de la clase
- **THEN** omite todas las sesiones que ya tienen `confirmation_sent_at` registrado

### Requirement: Respuesta directa por enlace y liberación instantánea de cupo
El sistema SHALL procesar los enlaces **"Confirmo asistencia"** y **"No puedo asistir"** firmados con `confirmation_token` sin requerir inicio de sesión previo, actualizando todos los bloques de la sesión (`session_group_id`) y liberando los cupos al instante en la grilla pública si el alumno no puede asistir.

#### Scenario: Alumno confirma asistencia desde el correo
- **WHEN** el alumno abre el enlace **"Confirmo asistencia"** de una sesión activa válida
- **THEN** todos los bloques de la sesión pasan a estado `confirmed` con `confirmed_at` registrado y se muestra una página de confirmación clara en español

#### Scenario: Alumno indica "No puedo asistir" y libera cupo al instante
- **WHEN** el alumno abre el enlace **"No puedo asistir"** de una sesión activa válida
- **THEN** todos los bloques de la sesión pasan a estado `cancelled_by_student` con `cancelled_at` registrado, los cupos vuelven a figurar disponibles al instante en `/horarios` y se muestra una confirmación de cancelación

#### Scenario: Enlace inválido o sesión ya procesada
- **WHEN** alguien abre un enlace con `confirmation_token` inexistente o de una sesión ya cancelada o dictada
- **THEN** el sistema no modifica ningún registro y muestra un mensaje informativo claro

### Requirement: Aviso automático por correo ante suspensión de turno
El sistema SHALL enviar automáticamente un correo electrónico a cada alumno con reserva activa afectada cuando el Administrador bloquea una franja individual o un rango horario, informando la suspensión, el motivo (si existe) y enlaces directos a los próximos horarios disponibles en `/horarios`.

#### Scenario: Docente bloquea turno con alumnos inscriptos
- **WHEN** el Administrador bloquea una franja o rango que tenía alumnos con correo registrado y reserva activa
- **THEN** el sistema cancela esas reservas (`cancelled_by_admin`), consulta los próximos horarios disponibles y envía un correo electrónico a cada alumno afectado con los horarios alternativos y enlace directo a `/horarios`, registrando cada envío en `notification_logs`

### Requirement: Auditoría y configuración segura del proveedor de correo
El sistema SHALL registrar cada intento de envío de correo en `public.notification_logs` (accesible solo para el rol `admin`) y soportar envío vía Resend o SMTP (Nodemailer) sin exponer credenciales en el cliente.

#### Scenario: Proveedor de correo sin credenciales en entorno local
- **WHEN** se dispara un envío en desarrollo local sin `RESEND_API_KEY` ni credenciales SMTP configuradas
- **THEN** el sistema no falla la operación principal de negocio, registra el correo con estado `skipped_no_provider` en `notification_logs` e informa al docente en la interfaz que falta configurar el proveedor de correo

### Requirement: Antelación unificada en minutos con traducción en horas, rango manual configurable y confirmación previa
El sistema SHALL permitir configurar la antelación de recordatorios en **minutos** mostrando su equivalencia en horas en tiempo real tanto en Configuración Global como en Notificaciones, SHALL ofrecer un envío manual con rango personalizable en minutos/horas, y SHALL exigir confirmación mediante `ConfirmModal` antes de disparar cualquier correo de recordatorio (individual o por rango).

#### Scenario: Docente envía recordatorios con rango personalizado tras confirmar
- **WHEN** el Administrador ingresa un rango en minutos (ej. 240 min = 4 horas) o presiona "Enviar recordatorio" sobre una reserva individual
- **THEN** el sistema muestra la equivalencia en horas y abre un `ConfirmModal` detallando el alcance antes de despachar correos reales

### Requirement: Resolución segura de URL base para enlaces en correos transaccionales
La función `getAppBaseUrl()` SHALL resolver siempre una URL pública válida en despliegues de Vercel, evitando generar enlaces hacia `localhost` o `127.0.0.1` en producción.

#### Scenario: Despliegue en Vercel sin NEXT_PUBLIC_APP_URL o con localhost accidental
- **WHEN** el servidor envía un correo transaccional desde Vercel (`VERCEL=1`) y `NEXT_PUBLIC_APP_URL` está ausente o apunta a `localhost` / `127.0.0.1`
- **THEN** `getAppBaseUrl()` descarta la dirección local y utiliza `https://${VERCEL_PROJECT_PRODUCTION_URL}` (o `https://${VERCEL_URL}` como respaldo)
- **AND** en entorno local sin `VERCEL=1` conserva `http://localhost:3000` como respaldo por defecto.
