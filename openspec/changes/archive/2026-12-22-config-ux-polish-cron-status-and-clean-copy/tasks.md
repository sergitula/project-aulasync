## 1. Base de datos y pulso del cron
- [x] 1.1 Aplicar migración `add_last_cron_run_at_to_app_settings` vía Supabase MCP, crear `supabase/prod-patch-change-33.sql`, actualizar `src/types/database.types.ts` y verificar `get_advisors`.
- [x] 1.2 Actualizar `src/app/api/cron/send-confirmations/route.ts` para guardar `last_cron_run_at` en cada ejecución autorizada.

## 2. Pulido UX en `/admin/configuracion`
- [x] 2.1 Calcular estado real del servicio automático en `src/app/admin/configuracion/page.tsx` y pasarlo a `ConfigAdminClient`.
- [x] 2.2 Rediseñar cabecera con badges alineados + tooltip del servicio automático, deshabilitar inputs de antelación cuando no apliquen, quitar cartel técnico de Vercel/cron y limpiar todos los paréntesis redundantes usando sufijo `min` integrado.

## 3. Verificación y despliegue
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, archivar Cambio #33 y desplegar en `main` y `production`.
