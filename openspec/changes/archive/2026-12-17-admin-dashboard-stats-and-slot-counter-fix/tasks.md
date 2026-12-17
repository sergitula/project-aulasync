## 1. Corrección de contador en Agenda
- [x] 1.1 Actualizar el contador de la pestaña `Agenda de turnos` en `src/app/admin/horarios/schedule-admin-client.tsx` para usar `visibleSlots.length`.

## 2. Resumen docente enriquecido (`/admin`)
- [x] 2.1 Calcular en servidor los 6 KPIs (clases de hoy, disponibilidad 7 días en horas + franjas futuras, dictadas del mes, ingresos del mes, saldo pendiente total, alumnos activos) en `src/app/admin/page.tsx`.
- [x] 2.2 Agregar bloques "Pendientes de atención" (altas pendientes, clases pasadas sin cerrar, top 3 saldos pendientes) y "Próximas clases" (hasta 5 sesiones futuras) en `src/app/admin/page.tsx`.

## 3. Validación y despliegue
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #17 y subir a `main` y `production`.
