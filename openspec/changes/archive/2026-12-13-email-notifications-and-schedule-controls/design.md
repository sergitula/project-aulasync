# Design

## Context

El Cambio #2 dejó operativos materias, alumnos, plantillas por jornada, franjas de 30 min, sesiones multi-bloque (`session_group_id`), múltiples materias por sesión, bloqueo por rango y Vista Lista/Tabla en `/horarios`. Ver `proposal.md` para la motivación y el alcance del Cambio #3.

## Goals / Non-Goals

**Goals:**
- Implementar envío transaccional **100% por correo electrónico** desde Node.js soportando tanto **Resend** (`RESEND_API_KEY`) como **SMTP / Nodemailer** (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, por ejemplo Gmail App Password), con degradación segura en desarrollo local si no hay credenciales.
- Garantizar **1 solo correo por sesión (`session_group_id`)** en recordatorios de confirmación y **liberación instantánea de cupo** al hacer clic en *"No puedo asistir"*.
- Enviar automáticamente correos de suspensión con **horarios alternativos reales** al bloquear un turno o rango con alumnos inscriptos.
- Sumar cancelación directa desde `/horarios`, eliminación por rango de fechas y eliminación forzada de turnos con alumnos bajo doble advertencia (protegiendo clases `"Dictada"`).

**Non-Goals:**
- Integración con WhatsApp (se mantiene como extensión futura).
- Facturación / cuenta corriente (Cambio #4) y exportación a Excel (Cambio #5).
- Tests automatizados (etapa final del proyecto).

## Decisions

### 1. Tabla `public.notification_logs` y nuevas RPCs en Supabase
Se aplicará la migración `email_notifications_and_slot_controls`:
- **Tabla `public.notification_logs`**:
  - `id uuid PK DEFAULT gen_random_uuid()`, `notification_type text NOT NULL CHECK (notification_type IN ('confirmation_reminder', 'slot_suspended'))`, `recipient_email text NOT NULL`, `student_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL`, `session_group_id uuid`, `subject text NOT NULL`, `status text NOT NULL CHECK (status IN ('sent', 'failed', 'skipped_no_provider'))`, `provider text`, `error_message text`, `created_at timestamptz NOT NULL DEFAULT now()`.
  - RLS habilitado con política exclusiva para `admin` (`private.is_admin()`).
- **RPC `public.respond_booking_confirmation(p_token uuid, p_action text)`** (`SECURITY DEFINER`, `SET search_path = ''`, `GRANT EXECUTE TO anon, authenticated`):
  - Localiza la reserva por `confirmation_token = p_token`, obtiene su `session_group_id`, valida que los bloques estén en estado `booked` o `confirmed`, y:
    - Si `p_action = 'confirm'`: actualiza todos los bloques activos del `session_group_id` a `status = 'confirmed'`, `confirmed_at = now()`.
    - Si `p_action = 'cancel'`: actualiza todos los bloques activos del `session_group_id` a `status = 'cancelled_by_student'`, `cancelled_at = now()` (liberando el cupo al instante).
  - Devuelve únicamente un resumen seguro sin PII (`outcome`, `slot_date`, `start_time`, `end_time`, `subjects_summary`).
- **RPC `public.admin_delete_slots_by_date_range(p_from_date date, p_to_date date, p_start_time time DEFAULT NULL, p_end_time time DEFAULT NULL)`** (`SECURITY INVOKER`):
  - Elimina únicamente franjas sin reservas (`NOT EXISTS (SELECT 1 FROM public.bookings ...)`) en el rango de fechas `[p_from_date, p_to_date]` (y opcionalmente dentro del rango horario). Devuelve `(deleted_slots, skipped_with_bookings)`.
- **RPC `public.admin_force_delete_slot(p_slot_id uuid)`** (`SECURITY INVOKER`):
  - Verifica `private.is_admin()`.
  - Rechaza con excepción clara si alguna reserva de esa franja tiene `status = 'taught'` o está referenciada en `public.ledger_entries`.
  - Si solo hay reservas pendientes/canceladas, elimina esas reservas y luego la franja en una sola transacción.

### 2. Capa de correo electrónico en Node.js (`src/lib/email/`)
- `src/lib/email/mailer.ts`:
  - Prioridad de transporte:
    1. Si existe `RESEND_API_KEY`: envía mediante `fetch("https://api.resend.com/emails")` usando `EMAIL_FROM` (por defecto `AulaSync <onboarding@resend.dev>`).
    2. Si existen `SMTP_HOST`, `SMTP_USER` y `SMTP_PASS`: envía con `nodemailer` (compatible con Gmail SMTP, Brevo, Mailtrap, etc.).
    3. Si no hay ninguno configurado: no lanza error; devuelve `{ status: "skipped_no_provider" }` para registrar en `notification_logs` e informar en la UI.
- `src/lib/email/templates.ts`:
  - `buildConfirmationReminderEmail(...)`: asunto claro + fecha, horario, duración, materias + dos botones HTML accesibles: **"Confirmo asistencia"** (`/api/confirmaciones/[token]?action=confirm`) y **"No puedo asistir"** (`/api/confirmaciones/[token]?action=cancel`).
  - `buildSlotSuspendedEmail(...)`: asunto claro + turno suspendido + motivo (si existe) + lista de hasta 5 próximos horarios disponibles con enlace directo a `/horarios`.

### 3. Disparo de notificaciones (Cron + Manual + Bloqueo)
- **Bloqueo individual o por rango** (`blockSlotByAdmin` y `blockSlotsRangeByAdmin` en `src/app/admin/horarios/actions.ts`):
  - Antes de invocar `admin_block_slot` / `admin_block_slots_range`, obtiene los alumnos con reservas activas y correo registrado dentro de la(s) franja(s) afectada(s) (agrupados por alumno/sesión para no enviar correos duplicados).
  - Bloquea la(s) franja(s), consulta los próximos horarios libres vía `get_public_schedule_availability` y envía 1 correo de suspensión por alumno afectado registrando cada intento en `notification_logs`.
- **Recordatorios previos a la clase**:
  - Servicio compartido `src/lib/email/send-pending-confirmations.ts` reutilizado tanto por:
    - Route Handler `GET/POST /api/cron/send-confirmations` (protegido con `Authorization: Bearer <CRON_SECRET>`, usando cliente server-only con `SUPABASE_SERVICE_ROLE_KEY` si está presente).
    - Botón manual **"Enviar recordatorios pendientes"** en `/admin/horarios` (usa la sesión `admin` autenticada del docente, ideal para probar y operar incluso sin cron externo configurado).
  - En `/admin/horarios` se agrega también una vista resumida de los últimos envíos de `notification_logs`.

### 4. Mejoras de control en `/horarios` y `/admin/horarios`
- **`/horarios` (cancelación directa)**:
  - `page.tsx` envía `myBookings: { slot_id: string; session_group_id: string }[]`.
  - En Vista Lista: los bloques propios muestran el botón **"Cancelar mi reserva"** (con confirmación rápida en 1 clic adicional *"¿Confirmar cancelación?"*).
  - En Vista Tabla: al hacer clic en una celda **`Tu turno`**, se abre un pequeño panel arriba de la tabla con el resumen de esa sesión y el botón **"Cancelar mi reserva"**.
- **`/admin/horarios` (eliminación por rango de fechas y eliminación forzada)**:
  - El panel *"Bloquear o eliminar turnos por rango"* pasa a soportar **Fecha desde** y **Fecha hasta** (por defecto iguales para 1 día, o ajustables para 7/14/30 días) al eliminar turnos vacíos.
  - En cada tarjeta de franja con alumnos inscriptos (sin clases `taught`), se habilita un botón **"Eliminar turno"** que despliega una caja roja con advertencia explícita (*"Esta franja tiene alumnos inscriptos. Eliminarla borrará sus reservas SIN enviar correo de suspensión. Si querés avisarles, usá Bloquear"*) y un checkbox obligatorio de confirmación antes de habilitar el botón final.

## Risks / Trade-offs

- **Envío real requiere credenciales externas (Resend o SMTP)** → Mitigado con `skipped_no_provider` limpio y guía breve de variables de entorno (`.env`) para conectar Gmail SMTP o Resend en 2 minutos.
- **Prefetch de enlaces en clientes de correo** → El Route Handler `/api/confirmaciones/[token]` ignora `HEAD` y ejecuta la RPC idempotentemente solo en `GET` con parámetro explícito `action=confirm|cancel`, redirigiendo inmediatamente a `/confirmacion/[token]?result=...`.

## Migration Plan

1. Aplicar migración `email_notifications_and_slot_controls` vía Supabase MCP (`apply_migration`), verificar con `get_advisors` y regenerar `src/types/database.types.ts`.
2. Instalar `nodemailer` y `@types/nodemailer` (Resend se consume vía `fetch` nativo sin dependencias adicionales).
3. Implementar `src/lib/email/*`, `/api/confirmaciones/[token]`, `/confirmacion/[token]`, `/api/cron/send-confirmations`, mejoras en `/horarios` y `/admin/horarios`.
4. Validar con `npx tsc --noEmit`, `npm run lint` y `npm run build`.
