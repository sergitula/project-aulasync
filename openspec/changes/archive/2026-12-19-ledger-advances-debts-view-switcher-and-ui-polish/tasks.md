## 1. Switch Vista Docente / Vista Alumno
- [x] 1.1 Crear `src/lib/auth/view-mode.ts` y agregar `toggleAdminViewModeAction` en `src/app/auth/actions.ts`.
- [x] 1.2 Actualizar `src/components/app-navbar.tsx`, `src/components/app-navbar-client.tsx` y `src/app/horarios/page.tsx` para soportar el cambio de vista desde el menú del perfil.

## 2. Pulido de Agenda y Plantilla semanal
- [x] 2.1 Agregar `min={todayIso}` en `Fecha desde` y en `Agregar franja puntual`, y corregir alineación de "Generar turnos desde la plantilla" separando `Vaciar plantilla completa` en `src/app/admin/horarios/schedule-admin-client.tsx`.

## 3. Cuenta Corriente: Pagos adelantados y Deudas previas
- [x] 3.1 Actualizar `recordPaymentByAdmin` (tipo Pago adelantado/Seña) y agregar `recordManualChargeByAdmin` en `src/app/admin/cuenta-corriente/actions.ts`.
- [x] 3.2 Agregar botón desplegable "Registrar deuda previa / cargo manual" y destacar Saldo a favor en `src/app/admin/cuenta-corriente/ledger-admin-client.tsx` y `src/app/mi-cuenta/page.tsx`.

## 4. Validación y commit en main
- [x] 4.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #20 y commitear en `main` (sin tocar `production`).
