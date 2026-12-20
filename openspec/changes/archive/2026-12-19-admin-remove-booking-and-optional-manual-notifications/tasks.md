## 1. Base de datos y tipos
- [x] 1.1 Aplicar migración aditiva en Supabase local, verificar advisors, generar `supabase/prod-patch-change-25.sql` y actualizar `src/types/database.types.ts`.

## 2. Plantillas, acción Quitar del turno y UI en Agenda
- [x] 2.1 Agregar `buildAdminAddedBookingEmail` y `buildAdminRemovedBookingEmail` en `src/lib/email/templates.ts` y tests en `tests/unit/email-templates.test.ts`.
- [x] 2.2 Implementar `removeStudentBookingSessionByAdmin` y avisos opcionales en `addStudentToSlotByAdmin` en `src/app/admin/horarios/actions.ts`.
- [x] 2.3 Agregar botón `Quitar del turno` con `ConfirmModal` en `src/app/admin/horarios/schedule-admin-client.tsx`.

## 3. Switches en /admin/configuracion
- [x] 3.1 Agregar `updateAdminManualNotificationPrefsAction` en `src/app/admin/configuracion/actions.ts` y el bloque de checkboxes en `src/app/admin/configuracion/config-client.tsx`.

## 4. Validación y commit en main
- [x] 4.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #25 y subir a `main`.
