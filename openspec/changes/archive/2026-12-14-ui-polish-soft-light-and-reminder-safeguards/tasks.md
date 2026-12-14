## 1. Modo Claro suave y resaltado en /horarios
- [x] 1.1 Ajustar paleta cálida suave para Modo Claro en `src/app/globals.css`.
- [x] 1.2 Resaltar el botón "Tu turno ×" en `src/app/horarios/schedule-grid-client.tsx` con relleno sólido de alto contraste.

## 2. Rango personalizado en motor de recordatorios
- [x] 2.1 Soportar `customLeadMinutes` en `src/lib/email/send-pending-confirmations.ts` y `triggerPendingConfirmationsByAdmin` en `src/app/admin/horarios/actions.ts`, y unificar `updateReminderSettingsByAdmin` en minutos.

## 3. UI de minutos/horas unificados y ConfirmModal en recordatorios
- [x] 3.1 Mostrar minutos + traducción en horas en vivo (con presets rápidos) en Configuración global y Notificaciones en `src/app/admin/horarios/schedule-admin-client.tsx`.
- [x] 3.2 Proteger con `ConfirmModal` el envío individual de recordatorio y los envíos por ventana configurada / rango personalizado.

## 4. Validación final y despliegue a main
- [x] 4.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #10 y subir a `origin main`.
