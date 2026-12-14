# Design: Suite de tests automatizados y verificación integral

## Decisiones Técnicas
1. **Vitest para tests unitarios**: Rápido, soporte nativo de TypeScript y alias `@/*` alineado con `tsconfig.json`. Se ubica la suite en `tests/unit/*.test.ts`.
2. **Playwright para E2E**: Usa Chromium headless contra la aplicación (`webServer` configurable o servidor local en `http://localhost:3000`). Se ubica en `tests/e2e/*.spec.ts`.
3. **Verificación SQL no destructiva**: Se ejecuta vía Supabase MCP en un bloque `DO $$ ... $$` dentro de `BEGIN ... ROLLBACK` para garantizar 0 contaminación en la base de datos real (`eivpfrshtylstydlxrpy`).
4. **Aislamiento de ESLint / TypeScript**: Configurar `vitest.config.ts` y `playwright.config.ts` sin interferir con `next build` ni `npm run lint`.
