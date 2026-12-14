## 1. Configuración de Vitest y Tests Unitarios
- [x] 1.1 Instalar `vitest` y crear `vitest.config.ts` con soporte de alias `@/*` y script `test` en `package.json`.
- [x] 1.2 Crear tests unitarios en `tests/unit/` para `profile.ts`, `date-utils.ts`, `format-currency.ts` y `templates.ts`.
- [x] 1.3 Ejecutar `npm test` y verificar 100% de tests en verde.

## 2. Verificación transaccional de reglas SQL y RLS
- [x] 2.1 Ejecutar batería SQL en transacción `BEGIN ... ROLLBACK` sobre Supabase verificando privacidad de invitados, cupos Estricto/Mixto, marcado parcial `admin_mark_session_taught`, protección contable en `admin_delete_student` y bloqueo de escalada de rol.

## 3. Configuración de Playwright y Tests E2E
- [x] 3.1 Instalar `@playwright/test`, crear `playwright.config.ts` y agregar script `test:e2e` en `package.json`.
- [x] 3.2 Crear suite E2E en `tests/e2e/public-and-security.spec.ts` cubriendo rutas públicas, redirección de rutas privadas sin sesión, alternancia/persistencia de Modo Oscuro/Claro y responsividad `375px`.
- [x] 3.3 Ejecutar `npm run test:e2e` y verificar resultados junto al usuario.

## 4. Validación final del proyecto
- [x] 4.1 Ejecutar `openspec validate "automated-test-suite" --strict`, `npx tsc --noEmit`, `npm run lint` y `npm run build`.
