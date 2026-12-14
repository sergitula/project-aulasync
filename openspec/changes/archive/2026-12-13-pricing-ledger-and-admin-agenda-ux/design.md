# Design

## Context

El proyecto ya cuenta con la base de datos inicial (incluidas `pricing_items` y `ledger_entries` con RLS habilitado), autenticación Google, onboarding, horarios/cupos multi-bloque y notificaciones por correo electrónico. Ver `proposal.md` para la motivación y el alcance del Cambio #4.

## Goals / Non-Goals

**Goals:**
- Habilitar la cartelera pública `/precios` (Invitados y Alumnos) y su gestión en `/admin/precios` con designación atómica de tarifa base por hora (`is_default_base_rate`).
- Implementar el Libro Mayor completo (`/admin/cuenta-corriente` y `/mi-cuenta`) garantizando que solo las sesiones marcadas como `"Dictada"` generen un cargo único editable en `ledger_entries`, mientras `"No dictada"` no genera cobro.
- Mejorar la operación diaria del docente en `/admin` y `/admin/horarios`: conteo real de sesiones únicas, Vista Tabla configurable con datos del alumno y acciones directas por reserva (Enviar recordatorio, Marcar Dictada, No dictada).

**Non-Goals:**
- Exportación a Excel `.xlsx` (Cambio #5).
- Integración de pasarelas de pago online o WhatsApp.
- Tests automatizados (diferidos para la etapa final).

## Decisions

### 1. RPCs atómicas en Supabase para tarifa base y marcación de clases
Se aplicará la migración `pricing_and_ledger_rpcs` con 3 funciones `SECURITY INVOKER` (`SET search_path = ''`, validando `private.is_admin()`):
- **`public.admin_set_default_base_rate(p_pricing_item_id uuid)`**: desmarca cualquier `is_default_base_rate = true` previo y marca el ítem elegido en una sola transacción (respetando el índice único parcial `pricing_items_single_default_base_rate`).
- **`public.admin_mark_session_taught(p_session_group_id uuid, p_amount numeric, p_note text DEFAULT NULL)`**:
  - Verifica que la sesión tenga bloques en `booked`/`confirmed` y no haya sido ya marcada como `taught`.
  - Actualiza todos los bloques de `session_group_id` a `status = 'taught'`.
  - Inserta **1 único registro** en `public.ledger_entries` (`entry_type = 'charge'`, `student_id`, `booking_id = primer bloque de la sesión`, `amount = p_amount`, `note`, `created_by = private.current_profile_id()`).
  - Si `p_amount <= 0`, rechaza (salvo que el docente quiera usar `"No dictada"` o un monto positivo; si necesita clase bonificada a `$0`, se puede marcar `"No dictada"` o documentar nota). *Nota*: `ledger_entries.amount` tiene `CHECK (amount > 0)`, por lo que el cargo siempre es `> 0`; si una clase no se cobra, el docente usa `"No dictada"` o registra un pago compensatorio.
- **`public.admin_mark_session_not_taught(p_session_group_id uuid)`**:
  - Actualiza los bloques activos de `session_group_id` a `status = 'not_taught'` sin crear ningún movimiento en `ledger_entries`.

### 2. Cálculo del monto sugerido al marcar "Dictada"
- Al abrir el formulario inline **"Marcar Dictada"** sobre una sesión en `/admin/horarios`:
  - Se calcula la duración total de la sesión en minutos (`end_time - start_time` de todos los bloques del `session_group_id`, ej. `90 min` = `1.5 horas`).
  - Si existe un ítem activo en `pricing_items` con `is_default_base_rate = true` (tarifa por hora, ej. `$10.000`), se precarga `Math.round(baseRate * (durationMinutes / 60))` (ej. `$15.000`).
  - El campo de monto es **totalmente editable** por el docente antes de confirmar, y la nota por defecto describe simplemente la fecha, horario y materia(s) de la clase (sin referencias públicas a descuentos particulares).

### 3. Cálculo de saldo en Cuenta Corriente (Libro Mayor)
- Convención clara para el alumno y el docente:
  - `total_cargos = SUM(amount WHERE entry_type = 'charge')`
  - `total_pagos = SUM(amount WHERE entry_type = 'payment')`
  - `saldo = total_cargos - total_pagos`:
    - `saldo > 0` → **Pendiente a pagar** (`$X`)
    - `saldo === 0` → **Al día** (`$0`)
    - `saldo < 0` → **Saldo a favor** (`$Math.abs(saldo)`)
- Protección de ruta `/mi-cuenta`: agregar `"/mi-cuenta"` a `PROTECTED_PREFIXES` en `src/lib/supabase/proxy.ts`.

### 4. Mejoras UX en `/admin` y `/admin/horarios`
- **Conteo real de clases activas en `/admin`**: consultar `session_group_id` de reservas `booked`/`confirmed` y contar valores únicos (`new Set(...).size`) en lugar de `count` por fila de bloque.
- **Vista Tabla configurable en `/admin/horarios`**:
  - Barra compacta de checkboxes sobre la tabla docente: `Nombre` (default `true`), `Materia` (default `false`), `Grupo/Tema` (default `false`), `Estado` (default `false`), guardados en `localStorage` bajo `aulasync.adminTableCols`.
  - Si hay 1 alumno en la celda, muestra ej. `Sofía F.` (y opcionalmente materia/grupo/estado en líneas compactas); si hay múltiples (modo mixto/grupo), muestra `Sofía F. +1` (o los nombres compactos).
- **Botón individual "Enviar recordatorio"**:
  - Se ubica directamente en cada fila de alumno dentro de `AdminSlotCard` (visible tanto en Vista Lista como al hacer clic en cualquier celda de la Vista Tabla).
  - Llama a `sendSingleSessionReminderByAdmin(session_group_id)` reutilizando `buildConfirmationReminderEmail` y `sendTransactionalEmail`, enviando 1 correo por la sesión completa (`start_time` del primer bloque a `end_time` del último bloque), actualizando `confirmation_sent_at` y registrando en `notification_logs`.

## Risks / Trade-offs

- **Cargo en `ledger_entries` cuando `amount` tiene `CHECK (amount > 0)`** → Si el docente quiere editar el precio a cualquier monto positivo (ej. descuento familiar del 50%), funciona directo sin etiquetas especiales. Si una clase no se cobra en absoluto, el docente usa **"No dictada"** (no genera cargo).
- **Edición de preferencias de tabla en `localStorage`** → Al ser una preferencia puramente visual del dispositivo del docente, `localStorage` evita escrituras innecesarias en base de datos y responde instantáneamente.

## Migration Plan

1. Aplicar migración `pricing_and_ledger_rpcs` vía Supabase MCP, verificar con `get_advisors` y regenerar `src/types/database.types.ts`.
2. Actualizar `src/lib/supabase/proxy.ts` y `src/components/app-navbar.tsx` (enlaces a `/precios`, `/mi-cuenta`, `/admin/precios`, `/admin/cuenta-corriente`).
3. Implementar `/precios`, `/admin/precios`, `/mi-cuenta`, `/admin/cuenta-corriente`, más las mejoras UX en `/admin` y `/admin/horarios`.
4. Verificar con `npx tsc --noEmit`, `npm run lint` y `npm run build`.
