# Proposal: Contraste en alertas del Resumen y tarjeta de contacto del docente en Precios

## Why
- En `/admin` ("Pendientes de atención"), las tarjetas de clases pasadas sin cerrar (`bg-rose-50/70`) y mayores saldos pendientes (`bg-slate-50/70`) no tenían override en Modo Oscuro, generando bajo contraste.
- En `/precios`, los alumnos e invitados necesitan ver el nombre del único docente (`Franco Tula`), su teléfono y un botón directo a WhatsApp junto a la franja de "Materias que dictamos", de forma independiente a las cuentas administradoras de prueba.

## What Changes
1. **Contraste en Modo Oscuro**: agregar overrides para `bg-slate-50/70` y `bg-rose-50/70` en `src/app/globals.css` y ajustar los estilos de las alertas en `src/app/admin/page.tsx` para lograr alta legibilidad en ambos temas.
2. **Contacto público del docente (`app_settings`)**:
   - Agregar `teacher_display_name` (default `'Franco Tula'`) y `teacher_whatsapp` a `public.app_settings` (migración local + `supabase/prod-patch-change-18.sql`).
   - En `/precios`, mostrar una tarjeta compacta de contacto del docente al lado de "Materias que dictamos" con nombre, teléfono y botón directo a WhatsApp (`https://wa.me/...`).
   - En `/admin/precios`, agregar un botón desplegable "Contacto del docente" para editar nombre y WhatsApp sin sobrecargar la vista.

## Impact
- `supabase/prod-patch-change-18.sql`
- `src/types/database.ts`
- `src/app/globals.css`
- `src/app/admin/page.tsx`
- `src/app/precios/page.tsx`
- `src/app/admin/precios/page.tsx`, `pricing-manager.tsx`, `actions.ts`
