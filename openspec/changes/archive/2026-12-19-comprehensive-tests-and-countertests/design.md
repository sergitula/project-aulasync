# Design: comprehensive-tests-and-countertests

- Vitest (`tests/unit/`): cubre lógica pura de validadores (`src/lib/validations/forms.ts`), urgencia (`src/lib/session-urgency.ts`), libro mayor (saldo a favor y deudas previas) y plantillas de correo docente (`src/lib/email/templates.ts`).
- Verificación SQL/RLS en transacción `BEGIN ... ROLLBACK` vía Supabase MCP sobre `eivpfrshtylstydlxrpy` para no dejar datos basura.
- Playwright (`tests/e2e/public-and-security.spec.ts`): suma verificación de `/admin/configuracion` y tarjeta docente en `/precios`.
