## 1. Backend de turnos automáticos y generación por días
- [x] 1.1 Actualizar `createScheduleTemplatesByRange`, `createSingleSlot` y `generateSlotsFromTemplates` en `src/app/admin/horarios/actions.ts`.

## 2. UI en /admin/horarios
- [x] 2.1 Bloquear y actualizar dinámicamente el campo Turno en Creador por Jornada y Franja puntual en `src/app/admin/horarios/schedule-admin-client.tsx`.
- [x] 2.2 Implementar selector flexible de días (`1` a `60`) con atajos rápidos, vista previa de fechas y `ConfirmModal` al generar franjas.

## 3. Validación final y despliegue a main
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #12 y subir a `origin main`.
