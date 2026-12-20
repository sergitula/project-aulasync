## 1. Blindaje y tests
- [x] 1.1 Actualizar `getAppBaseUrl()` en `src/lib/email/mailer.ts` con respaldo automático de `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` y bloqueo de `localhost` en Vercel.
- [x] 1.2 Agregar suite de tests unitarios en `tests/unit/email-base-url.test.ts`.
- [x] 1.3 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, archivar Cambio #32 y subir a `main` y `production`.
