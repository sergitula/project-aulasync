# Tasks

## 1. Base de datos y funciones RPC en Supabase (vía Supabase MCP)

- [x] 1.1 Aplicar la migración `email_notifications_and_slot_controls` en Supabase (`eivpfrshtylstydlxrpy`) creando la tabla `public.notification_logs` (con RLS solo `admin` e índices) y las RPCs `respond_booking_confirmation`, `admin_delete_slots_by_date_range` y `admin_force_delete_slot`. Verificar con `get_advisors` (`security` y `performance`).
- [x] 1.2 Regenerar `src/types/database.types.ts` mediante `generate_typescript_types` y verificar compilación con `npx tsc --noEmit`.

## 2. Servicio transaccional de correo y confirmación por enlace

- [x] 2.1 Instalar `nodemailer` y `@types/nodemailer` y crear `src/lib/email/mailer.ts` (soporte Resend vía `fetch` + Nodemailer SMTP + fallback seguro `skipped_no_provider`) y `src/lib/email/templates.ts` (plantillas HTML limpias para recordatorio de confirmación con botones directos y suspensión con horarios alternativos). Verificar con `npx tsc --noEmit`.
- [x] 2.2 Implementar el Route Handler `src/app/api/confirmaciones/[token]/route.ts` y la página de respuesta `src/app/confirmacion/[token]/page.tsx` para procesar "Confirmo asistencia" y "No puedo asistir" (liberando cupos al instante). Verificar con `npm run lint`.
- [x] 2.3 Implementar el servicio `src/lib/email/send-pending-confirmations.ts`, el cliente server-only opcional `src/lib/supabase/service.ts` y el Route Handler `src/app/api/cron/send-confirmations/route.ts` (protegido por `CRON_SECRET`). Verificar con `npx tsc --noEmit`.

## 3. Integración de correos en bloqueos y controles avanzados en `/admin/horarios`

- [x] 3.1 Actualizar `src/app/admin/horarios/actions.ts` para: (a) enviar correos automáticos con horarios alternativos al bloquear franjas/rangos con alumnos inscriptos, (b) disparar manualmente recordatorios pendientes desde el panel docente, (c) eliminar turnos vacíos por rango de fechas (`Desde fecha` → `Hasta fecha`) y (d) eliminar forzadamente un turno con alumnos inscriptos bajo advertencia explícita (`admin_force_delete_slot`). Verificar con `npx tsc --noEmit`.
- [x] 3.2 Actualizar `src/app/admin/horarios/schedule-admin-client.tsx` y `src/app/admin/horarios/page.tsx` para incluir rango de fechas en eliminación, flujo de doble advertencia en eliminación forzada, botón de envío manual de recordatorios y pestaña/sección de historial reciente de correos (`notification_logs`). Verificar con `npm run lint`.

## 4. Cancelación directa del alumno en `/horarios` y validación final

- [x] 4.1 Actualizar `src/app/horarios/page.tsx` y `src/app/horarios/schedule-grid-client.tsx` para permitir al alumno cancelar su propia reserva directamente desde `/horarios` (tanto en Vista Lista como en Vista Tabla) liberando toda la sesión al instante.
- [x] 4.2 Verificar el proyecto completo con `npx tsc --noEmit`, `npm run lint` y `npm run build`.

## 5. Verificación manual con el usuario

- [x] 5.1 Verificar junto al usuario en `localhost:3000`: cancelación directa desde `/horarios`, eliminación por rango de fechas y eliminación forzada con advertencia en `/admin/horarios`, envío de correos (o registro en `notification_logs`) y flujo de botones "Confirmo asistencia" / "No puedo asistir".

## Workflow follow-up

- Una vez aprobada e implementada la totalidad de las tareas, archivar el cambio `email-notifications-and-schedule-controls` con OpenSpec.
- Tests automatizados diferidos para la etapa final del proyecto según preferencia del usuario.
