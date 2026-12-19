# Proposal: Suite integral de pruebas y contra-pruebas (Unitarias, SQL/RLS y E2E)

## Why
- Luego de incorporar múltiples funcionalidades críticas (vínculos Padre/Tutor ↔ Alumnos, notificaciones al docente, pagos adelantados y deudas previas, validación campo por campo con `react-hook-form`, urgencia visual en `/admin` y apartado `/admin/configuracion`), es fundamental validar cada regla con **pruebas positivas y contra-pruebas negativas** antes del despliegue en el receso.

## What Changes
1. **Pruebas y contra-pruebas unitarias (Vitest)**:
   - `tests/unit/forms-validation.test.ts` (validadores de formularios: casos válidos e inválidos).
   - `tests/unit/session-urgency.test.ts` (semáforo `HOY · EN BREVE` / `HOY · URGENTE` / `HOY` / futuro).
   - `tests/unit/ledger-calculations.test.ts` (pagos adelantados, descuento progresivo de saldo a favor y deudas previas).
   - Ampliación de `tests/unit/email-templates.test.ts` (correos de cambios y recordatorios al docente).
2. **Pruebas y contra-pruebas SQL/RLS transaccionales (`BEGIN ... ROLLBACK`)**:
   - Verificar aislamiento RLS de `parent_student_links`, `profiles`, `bookings` y `ledger_entries`, restricciones de auto-vínculo/duplicados, bloqueo de `can_book = false` y reserva/cancelación por padre vinculado vs. no vinculado.
3. **Ampliación de Playwright E2E**:
   - Verificar protección de `/admin/configuracion` y presencia de tarjeta `Docente a cargo` en `/precios` sin filtrar PII de alumnos.

## Impact
- Solo en local y rama `main` (sin tocar `production`).
