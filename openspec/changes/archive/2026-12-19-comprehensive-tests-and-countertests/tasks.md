## 1. Pruebas y contra-pruebas unitarias (Vitest)
- [x] 1.1 Crear `tests/unit/forms-validation.test.ts`, `tests/unit/session-urgency.test.ts` y `tests/unit/ledger-calculations.test.ts`, y ampliar `tests/unit/email-templates.test.ts`.

## 2. Pruebas y contra-pruebas SQL/RLS y E2E
- [x] 2.1 Ejecutar verificación transaccional SQL/RLS (`BEGIN ... ROLLBACK`) sobre Supabase local para vínculos Padre/Tutor, `can_book`, reservas y cancelaciones.
- [x] 2.2 Ampliar `tests/e2e/public-and-security.spec.ts` para `/admin/configuracion` y `/precios`.

## 3. Validación final y commit en main
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #24 y commitear en `main`.
