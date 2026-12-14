# Change: Modo claro suave, resaltado de "Tu turno", minutos/horas unificados y ConfirmModal en recordatorios

## Why
1. **Visibilidad de reservas propias (`/horarios`)**: El indicador "Tu turno ×" en la tabla semanal se ve demasiado parecido a los turnos libres y necesita mayor contraste visual.
2. **Modo Claro más confortable**: El blanco puro (`#FFFFFF`) resulta encandilante; una paleta cálida tipo papel/piedra suave mejora la legibilidad y reduce la fatiga visual.
3. **Claridad y seguridad en recordatorios (`/admin/horarios`)**:
   - Unificar la antelación en **minutos** con su traducción en **horas** en tiempo real tanto en Configuración Global como en Notificaciones.
   - Reemplazar el botón ambiguo de "prueba manual 48 hs" por un **envío manual con rango personalizable en minutos/horas**.
   - Proteger **todos** los botones que envían correos de recordatorio (individual y masivos) con `ConfirmModal` para evitar envíos accidentales con días de anticipación.

## What Changes
- **Tema Modo Claro suave (`src/app/globals.css`)**: Paleta cálida piedra/marfil (`#EFECE6` fondo, `#FAF8F5` tarjetas, `#F4F1EB` superficies secundarias, `#DDD8CE` bordes, `#1F2937` texto principal).
- **Resaltado de "Tu turno ×" (`src/app/horarios/schedule-grid-client.tsx`)**: Estilo sólido de alto contraste (esmeralda sólido `#6EE7B7` con texto oscuro `#052E22` en modo oscuro y `bg-emerald-600 text-white` en modo claro) frente a turnos libres traslúcidos.
- **Motor y controles de recordatorios (`src/lib/email/send-pending-confirmations.ts`, `src/app/admin/horarios/actions.ts`, `schedule-admin-client.tsx`)**:
  - Soportar `customLeadMinutes` en `sendPendingConfirmations` y `triggerPendingConfirmationsByAdmin`.
  - Unificar inputs de antelación en minutos con equivalencia en vivo (`formatDurationMinutes`) y accesos rápidos (`30 min`, `1 h`, `2 h`, `4 h`, `24 h`) en Configuración global y Notificaciones.
  - Agregar `ConfirmModal` (variante `warning`) a: **Enviar/Reenviar recordatorio** individual, **Enviar según antelación configurada** y **Enviar en rango personalizado**.

## Impact
- Affected specs: `ui-theme-and-navigation`, `email-notifications`.
- Affected code: `src/app/globals.css`, `src/app/horarios/schedule-grid-client.tsx`, `src/lib/email/send-pending-confirmations.ts`, `src/app/admin/horarios/actions.ts`, `src/app/admin/horarios/schedule-admin-client.tsx`. No requiere migraciones de base de datos.
