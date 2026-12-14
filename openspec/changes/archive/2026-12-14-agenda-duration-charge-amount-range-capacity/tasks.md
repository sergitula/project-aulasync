## 1. Limpieza de datos de prueba y tarifa base en Supabase
- [x] 1.1 Limpiar `ledger_entries`, `bookings`, `schedule_slots` y `notification_logs` de prueba (conservando `profiles`, `subjects`, `pricing_items` y `schedule_templates`) y establecer `Clase Personalizada (1 hora)` como tarifa base activa (`is_default_base_rate = true`).

## 2. Cupo por rango, duración de sesión y monto cobrado en Agenda
- [x] 2.1 Agregar `updateSlotsCapacityRangeByAdmin` en `src/app/admin/horarios/actions.ts`.
- [x] 2.2 Cargar `chargeBySession` y `activePricingItems` en `src/app/admin/horarios/page.tsx`.
- [x] 2.3 Mostrar rango/duración en cada reserva, badge `Dictada · $ X`, atajos de tarifas activas en Marcar Dictada y control "Aplicar cupo al rango" en `src/app/admin/horarios/schedule-admin-client.tsx`.

## 3. Validación final y despliegue a main
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #11 y subir a `origin main`.
