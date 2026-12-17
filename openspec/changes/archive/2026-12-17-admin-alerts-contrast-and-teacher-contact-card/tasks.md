## 1. Base de datos y tipos
- [x] 1.1 Aplicar migración en Supabase (`teacher_display_name`, `teacher_whatsapp` en `app_settings`), verificar advisors y crear `supabase/prod-patch-change-18.sql`.
- [x] 1.2 Actualizar `src/types/database.ts` con las nuevas columnas de `app_settings`.

## 2. Contraste en Resumen docente y contacto del docente en Precios
- [x] 2.1 Corregir colores de "Pendientes de atención" en `src/app/admin/page.tsx` y `src/app/globals.css`.
- [x] 2.2 Agregar formulario desplegable "Contacto del docente" en `src/app/admin/precios/` (`page.tsx`, `pricing-manager.tsx`, `actions.ts`).
- [x] 2.3 Agregar tarjeta compacta del docente con botón de WhatsApp junto a "Materias que dictamos" en `src/app/precios/page.tsx`.

## 3. Validación y despliegue
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #18 y subir a `main` y `production`.
