# Diseño Técnico — Cambio #33

1. **Esquema**: `ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS last_cron_run_at timestamptz;` (nullable, sin impacto en datos existentes ni en políticas RLS ya definidas en `app_settings`).
2. **Pulso del cron**: en `src/app/api/cron/send-confirmations/route.ts`, actualizar `last_cron_run_at: new Date().toISOString()` en `app_settings` (`id = 1`) en cada ejecución autorizada.
3. **Cálculo puro en servidor**: en `src/app/admin/configuracion/page.tsx` calcular `cronHealth: "active" | "delayed" | "never"` (`<= 25 min` activo, `> 25 min` demorado, `null` pendiente) y texto relativo `lastCronRelative` (ej. `"hace 4 min"`, `"hace 1 h"`, `"hoy 05:10"`) para evitar `Date.now()` impuro durante render cliente.
4. **UI limpia**: sufijo `min` dentro del input (`pr-12` + `absolute right-3`), tooltip interactivo por hover y tap (`group` + estado `open` para móvil), y deshabilitación reactiva de inputs de antelación.
