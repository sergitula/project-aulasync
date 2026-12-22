# Cambio #33 — Pulido UX en `/admin/configuracion`, estado real del servicio automático con tooltip y textos limpios

## Por qué
En `/admin/configuracion`:
1. Al elegir **Modo Manual** en recordatorios a alumnos, el input de antelación seguía habilitado innecesariamente.
2. Abundaban paréntesis técnicos/repetitivos (`(en minutos)`, `(min)`, `(cron programado)`, `(solo a pedido)`, `(120 min (2 horas))`, `Proveedor de correo activo: smtp`).
3. El cartel técnico grande sobre `cron-job.org` y `Vercel Hobby` ya no es necesario una vez configurado; para el docente es mucho más útil un indicador compacto de estado real del servicio automático con tooltip explicativo.
4. El badge `Modo Manual` flotaba debajo del subtítulo y compartía el color verde del modo automático.

## Qué cambia
1. **Base de datos (`app_settings.last_cron_run_at`)**: nueva columna `timestamptz NULL` actualizada automáticamente por `/api/cron/send-confirmations` en cada ejecución exitosa (+ parche `supabase/prod-patch-change-33.sql`).
2. **Indicador de estado real del servicio automático con tooltip accesible** (hover en escritorio y tap en móvil) en el encabezado de `/admin/configuracion`, reemplazando el cartel técnico de Vercel/cron.
3. **Reubicación y diferenciación visual del badge de modo** (`● Automático` en verde esmeralda vs `● Manual` en ámbar neutro) alineado en la cabecera junto al estado del servicio automático.
4. **Deshabilitación inteligente de antelación**:
   - En *Notificaciones a alumnos*, deshabilitar el input de antelación cuando la modalidad es **Manual**.
   - En *Notificaciones al docente*, deshabilitar el input de antelación cuando está destildado el recordatorio previo.
5. **Limpieza total de paréntesis y textos técnicos**: sufijo `min` integrado dentro de los inputs numéricos, textos limpios (`Automático`, `Manual`, `Estricta`, `Mixta`), equivalencia directa (`= 2 horas antes de la clase`) y botones sin paréntesis anidados (`Enviar ventana actual · 2 horas`).
