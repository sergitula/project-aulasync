# Change: Turno automático por formato 24h, generación flexible de días y confirmación previa

## Why
1. **Turno Mañana/Tarde redundante**: Al ingresar horarios en formato 24 hs (ej. `09:00` o `15:00`), elegir manualmente "Mañana" o "Tarde" es innecesario y propenso a olvidos; además, una jornada continua que cruza las `13:00` debe clasificar cada bloque automáticamente.
2. **Generación de franjas rígida**: Limitar la generación a solo 1, 2 o 4 semanas impide generar 3, 5, 10 o 30 días exactos según la necesidad del docente.
3. **Confirmación antes de generar**: Presionar "Generar franjas" crea decenas de turnos en la agenda y conviene confirmar el rango de fechas mediante `ConfirmModal`.

## What Changes
- **Backend (`src/app/admin/horarios/actions.ts`)**:
  - Deducir `shift` automáticamente según la hora de inicio de cada bloque (`< 13:00` → `morning`, `>= 13:00` → `afternoon`) en `createScheduleTemplatesByRange` y `createSingleSlot`.
  - Actualizar `generateSlotsFromTemplates` para aceptar cantidad libre de días (`days` de `1` a `60`, manteniendo compatibilidad con `weeks`).
- **Interfaz (`/admin/horarios` — `schedule-admin-client.tsx`)**:
  - Campo **Turno** bloqueado (solo lectura) que se actualiza dinámicamente al cambiar las horas en **Creador por Jornada** y **Crear franja puntual** (mostrando `"Mañana"`, `"Tarde"` o `"Mañana y Tarde (automático)"`).
  - Selector numérico libre de días (`1` a `60`) con atajos rápidos (`3`, `7`, `14`, `30 días`), vista previa del rango de fechas exacto y confirmación mediante `ConfirmModal` antes de generar franjas.

## Impact
- Affected specs: `schedule-management`.
- Affected code: `src/app/admin/horarios/actions.ts`, `src/app/admin/horarios/schedule-admin-client.tsx`. No requiere migraciones de base de datos.
