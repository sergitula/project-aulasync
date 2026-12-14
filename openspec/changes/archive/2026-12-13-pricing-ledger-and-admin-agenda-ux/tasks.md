# Tasks

## 1. Migración de RPCs de Precios y Libro Mayor en Supabase (vía Supabase MCP)

- [x] 1.1 Aplicar la migración `pricing_and_ledger_rpcs` en Supabase (`eivpfrshtylstydlxrpy`) creando las RPCs `SECURITY INVOKER` `admin_set_default_base_rate`, `admin_mark_session_taught` y `admin_mark_session_not_taught`. Verificar con `get_advisors` (`security`).
- [x] 1.2 Regenerar `src/types/database.types.ts` mediante `generate_typescript_types` y verificar con `npx tsc --noEmit`.

## 2. Navegación, Proxy y Cartelera de Precios (`/precios` y `/admin/precios`)

- [x] 2.1 Agregar `/mi-cuenta` a `PROTECTED_PREFIXES` en `src/lib/supabase/proxy.ts` y actualizar `src/components/app-navbar.tsx` con enlaces a `Precios` (`/precios`), `Mi cuenta` (`/mi-cuenta` para autenticados), y en modo docente `Precios` (`/admin/precios`) y `Cuenta corriente` (`/admin/cuenta-corriente`). Verificar con `npm run lint`.
- [x] 2.2 Implementar la cartelera pública `/precios` (`src/app/precios/page.tsx`) y la gestión docente `/admin/precios` (`page.tsx`, `actions.ts`, `pricing-manager.tsx`) con alta, edición, orden, activación/desactivación y designación única de tarifa base por hora (`admin_set_default_base_rate`). Verificar con `npx tsc --noEmit`.

## 3. Libro Mayor Docente (`/admin/cuenta-corriente`) y Vista Alumno (`/mi-cuenta`)

- [x] 3.1 Implementar `/admin/cuenta-corriente` (`page.tsx`, `actions.ts`, `ledger-admin-client.tsx`) con resumen de saldos por alumno (pendiente a pagar, al día, saldo a favor), formulario de registro de pagos flexibles (fecha, monto, nota), detalle cronológico por alumno y anulación de movimiento erróneo. Verificar con `npx tsc --noEmit`.
- [x] 3.2 Implementar `/mi-cuenta` (`src/app/mi-cuenta/page.tsx`) para que el alumno consulte su saldo actual, detalle de clases dictadas y cronología de abonos realizados. Verificar con `npm run lint`.

## 4. Mejoras UX en Panel Docente (`/admin` y `/admin/horarios`) y Marcación de Clases

- [x] 4.1 Corregir el indicador de clases activas en `/admin/page.tsx` para contar sesiones únicas (`DISTINCT session_group_id`) y sumar accesos directos a `/admin/precios` y `/admin/cuenta-corriente`.
- [x] 4.2 Actualizar `/admin/horarios` (`page.tsx`, `actions.ts`, `schedule-admin-client.tsx`) para: (a) mostrar nombre del alumno y selector configurable de datos visibles en la Vista Tabla (persistido en `localStorage`), (b) agregar botón **"Enviar recordatorio"** individual por sesión dentro de la tarjeta del turno, y (c) agregar acciones **"Marcar Dictada"** (con tarifa base sugerida proporcional y editable) y **"No dictada"** directamente sobre cada sesión inscripta. Verificar con `npx tsc --noEmit`, `npm run lint` y `npm run build`.

## 5. Verificación manual con el usuario

- [x] 5.1 Verificar junto al usuario en `localhost:3000`: cartelera pública `/precios` y `/admin/precios`, Vista Tabla configurable y envío individual de recordatorio en `/admin/horarios`, marcación `"Dictada"` (monto editable) / `"No dictada"`, registro de pagos parciales/adelantados en `/admin/cuenta-corriente` y saldo transparente en `/mi-cuenta`.

## Workflow follow-up

- Una vez aprobada e implementada la totalidad de las tareas, archivar el cambio `pricing-ledger-and-admin-agenda-ux` con OpenSpec.
- Tests automatizados diferidos para la etapa final del proyecto según preferencia del usuario.
