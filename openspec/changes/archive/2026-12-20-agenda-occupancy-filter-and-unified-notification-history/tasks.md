## 1. Filtro Con/Sin reservas en Agenda
- [x] 1.1 Agregar estado y controles `Todos | Con reservas | Sin reservas` sobre `visibleSlots` en `src/app/admin/horarios/schedule-admin-client.tsx`.

## 2. Registro unificado y pestaña Historial de notificaciones
- [x] 2.1 Registrar envíos docentes y manuales en `notification_logs` en `src/lib/email/teacher-notifications.ts` y `src/app/admin/horarios/actions.ts`.
- [x] 2.2 Crear pestaña `Historial de notificaciones` a la derecha de `Configuración global` con filtros en `src/app/admin/configuracion/page.tsx` y `config-client.tsx`.

## 3. Validación y commit en main
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #26 y subir a `main`.
