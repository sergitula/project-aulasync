## 1. Base de datos y tipos
- [x] 1.1 Aplicar migración aditiva en Supabase local, verificar advisors, generar `supabase/prod-patch-change-21.sql` y actualizar `src/types/database.types.ts`.

## 2. Notificaciones al docente y cron unificado
- [x] 2.1 Agregar plantillas de correo docente en `src/lib/email/templates.ts` y lógica en `src/lib/email/teacher-notifications.ts`.
- [x] 2.2 Conectar avisos instantáneos en reservas, cancelaciones y respuestas de confirmación, y unificar `/api/cron/send-confirmations/route.ts`.

## 3. Nuevo apartado /admin/configuracion y limpieza de Agenda
- [x] 3.1 Crear `/admin/configuracion` (`page.tsx`, `loading.tsx`, `config-client.tsx`, `actions.ts`) y enlazarlo en navbar y `/admin`.
- [x] 3.2 Remover pestañas de Notificaciones y Configuración global de `/admin/horarios`.

## 4. Botón Notificar y 3 estados en /admin
- [x] 4.1 Agregar `<UpcomingSessionNotifyButton />` con estados `Sin notificar`, `Esperando confirmación` y `Confirmado ✓` en `/admin`.

## 5. Validación y commit local en main
- [x] 5.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #21 y commitear en `main`.
