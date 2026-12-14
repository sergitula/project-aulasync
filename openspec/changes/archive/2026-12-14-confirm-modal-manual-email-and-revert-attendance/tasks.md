## 1. Base de datos y tipos
- [x] 1.1 Aplicar migración `admin_revert_session_status` en Supabase y regenerar `src/types/database.types.ts`.

## 2. Componente ConfirmModal reutilizable
- [x] 2.1 Crear `src/components/confirm-modal.tsx` con soporte Dark/Light, variantes `primary`/`warning`/`danger`, tecla `Escape` y `children` opcionales.

## 3. Alumnos manuales y Precios
- [x] 3.1 Habilitar edición de correo solo para alumnos manuales en `src/app/admin/alumnos/actions.ts` y `students-manager.tsx`, y migrar confirmaciones de eliminar/baja a `ConfirmModal`.
- [x] 3.2 Migrar eliminación de tarifas en `src/app/admin/precios/pricing-manager.tsx` a `ConfirmModal`.

## 4. Cancelación de alumnos y Cuenta Corriente
- [x] 4.1 Agregar `ConfirmModal` para cancelar reservas en `src/app/horarios/schedule-grid-client.tsx` y `src/app/mis-clases/page.tsx` (extraer botón cliente reutilizable).
- [x] 4.2 Migrar anulación de movimientos y reseteo de ganancias en `src/app/admin/cuenta-corriente/ledger-admin-client.tsx` a `ConfirmModal`.

## 5. Confirmación y reversión en Agenda Docente
- [x] 5.1 Agregar `revertSessionStatusByAdmin` en `src/app/admin/horarios/actions.ts`.
- [x] 5.2 Integrar `ConfirmModal` en `schedule-admin-client.tsx` para Marcar Dictada (con monto formateado destacado), No dictada, Revertir estado, Eliminar turno, Limpiar día y Limpiar historial.

## 6. Validación final y despliegue a main
- [x] 6.1 Ejecutar `openspec validate --strict`, `npm test`, `npm run test:e2e`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, archivar Cambio #9 y subir a `origin main`.
