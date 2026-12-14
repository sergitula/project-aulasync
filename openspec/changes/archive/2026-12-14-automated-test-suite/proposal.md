# Change: Etapa final — Suite de tests automatizados y verificación integral

## Why
Todos los módulos funcionales de AulaSync (Cambios #1 al #7) están implementados, verificados manualmente y archivados en OpenSpec. Como acordamos desde el inicio del proyecto, esta etapa final incorpora la suite de tests automatizados para validar de forma repetible la lógica de negocio, las reglas críticas de PostgreSQL/RLS y los flujos E2E en navegador (incluyendo modo oscuro/claro, privacidad de invitados y responsividad móvil `375px`).

## What Changes
- **Capa 1 — Tests unitarios (`Vitest`)**:
  - Instalar `vitest` y agregar script `npm test`.
  - Cubrir validaciones de perfil/onboarding (`src/lib/validations/profile.ts`), utilidades de fechas/horarios (`src/lib/date-utils.ts`), formato de moneda (`src/lib/format-currency.ts`) y plantillas de correo HTML/texto (`src/lib/email/templates.ts`, incluyendo escape seguro y botones de confirmación/cancelación).
- **Capa 2 — Verificación de reglas críticas de base de datos y RLS**:
  - Ejecutar una batería transaccional (`BEGIN ... ROLLBACK`, sin dejar datos residuales en Supabase) validando: cero PII en `get_public_schedule_availability`, cupo Estricto vs Mixto, asistencia parcial en `admin_mark_session_taught`, protección contable en `admin_delete_student` y bloqueo de escalada de rol en `profiles`.
- **Capa 3 — Tests E2E en navegador (`Playwright`)**:
  - Instalar `@playwright/test`, configurar `playwright.config.ts` y agregar script `npm run test:e2e`.
  - Verificar rutas públicas (`/`, `/horarios` en vista Lista y Tabla, `/precios`, `/login`), protección de rutas privadas (`/admin`, `/mi-cuenta`, `/mis-clases`, `/perfil` → redirección a `/login`), alternancia y persistencia de Modo Oscuro/Claro, ausencia de PII para invitados y responsividad en `375px`.

## Impact
- Affected specs: `automated-testing` (new).
- Affected code: `package.json`, `vitest.config.ts`, `playwright.config.ts`, `tests/unit/*`, `tests/e2e/*`. No modifica la lógica de producción ni el esquema de Supabase.
