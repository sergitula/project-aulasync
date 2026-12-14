# Change: ConfirmModal reutilizable, edición de correo en alumnos manuales y reversión de clases dictadas

## Why
1. **Edición de correo en alumnos manuales (`/admin/alumnos`)**: Si un alumno manual fue cargado sin correo o con un error de tipeo, el docente necesita poder corregirlo para que luego se vincule automáticamente con Google; en cambio, si ya está vinculado con Google, el correo no debe ser editable.
2. **Prevención de clics accidentales**: Cancelar un turno desde `/horarios` o `/mis-clases` o marcar una clase como `Dictada` / `No dictada` sin confirmación puede provocar bajas involuntarias o errores de tipeo en el monto (ej. `$80.000` en lugar de `$8.000`).
3. **Reversión de estado de asistencia**: Si el docente marcó por error `No dictada` o cargó mal el monto de una clase `Dictada`, necesita poder revertir la sesión a estado pendiente/confirmado (eliminando automáticamente el cargo asociado si era `Dictada`) para volver a registrarla correctamente.
4. **UX uniforme con `ConfirmModal`**: Centralizar las confirmaciones críticas en un modal reutilizable con soporte para Modo Oscuro/Claro en lugar de cajas inline dispersas.

## What Changes
- **Base de datos (Supabase)**:
  - Agregar RPC atómico `public.admin_revert_session_status(p_session_group_id uuid)` que revierte bloques `taught`/`not_taught` de una sesión a `confirmed` y elimina el cargo asociado en `ledger_entries` si existía (respetando la integridad de cupo).
- **Componente reutilizable `src/components/confirm-modal.tsx`**:
  - Modal accesible con variantes `primary`, `warning` y `danger`, cierre con `Escape` y clic externo, soporte de contenido personalizado y estado de carga.
- **Padrón de alumnos (`/admin/alumnos`)**:
  - Campo `email` editable exclusivamente cuando `auth_user_id IS NULL` (y bloqueado tanto en UI como en servidor cuando está vinculado a Google).
  - Uso de `ConfirmModal` para eliminar y dar de baja alumnos.
- **Cancelación de alumnos (`/horarios` y `/mis-clases`)**:
  - Confirmación vía `ConfirmModal` antes de cancelar una reserva.
- **Agenda docente (`/admin/horarios`), Cuenta Corriente (`/admin/cuenta-corriente`) y Precios (`/admin/precios`)**:
  - `ConfirmModal` en **Marcar Dictada** (resumen con monto formateado destacado), **No dictada**, **Revertir estado** (para `taught` y `not_taught`), **Eliminar turno**, **Limpiar día**, **Limpiar historial**, **Anular movimiento**, **Resetear ganancias** y **Eliminar tarifa**.

## Impact
- Affected specs: `student-lifecycle`, `partial-session-attendance`, `ui-theme-and-navigation`.
- Affected code: `src/components/confirm-modal.tsx`, `src/app/admin/alumnos/*`, `src/app/horarios/*`, `src/app/mis-clases/*`, `src/app/admin/horarios/*`, `src/app/admin/cuenta-corriente/*`, `src/app/admin/precios/*`, `src/types/database.types.ts`.
