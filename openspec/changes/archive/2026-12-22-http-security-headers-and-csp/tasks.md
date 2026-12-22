## 1. Configuración de cabeceras de seguridad en `next.config.ts`
- [x] 1.1 Agregar `async headers()` en `next.config.ts` con `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y `Content-Security-Policy` derivada de los orígenes reales de la app.

## 2. Verificación
- [x] 2.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` y `npx playwright test --workers=2` (verificando ausencia de errores de CSP), y archivar Cambio #34.
