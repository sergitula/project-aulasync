# Design: Turno automático 24h y generación flexible con confirmación

## Decisiones Técnicas
1. **Regla 24h de turno**:
   - `startMinutes < 13 * 60` (antes de `13:00`) → `"morning"`.
   - `startMinutes >= 13 * 60` (`13:00` en adelante) → `"afternoon"`.
   - En `createScheduleTemplatesByRange`, la regla se evalúa por cada bloque `cursor` generado, permitiendo jornadas continuas (ej. `11:00` a `16:00`) sin dividirlas manualmente.
2. **Generación por días**:
   - `generateSlotsFromTemplates` lee `days` (entero entre `1` y `60`), con fallback a `weeks * 7` si `days` no está presente.
3. **UI en `schedule-admin-client.tsx`**:
   - Estados locales `singleStartTime`, `tplStartTime`, `tplEndTime`, `genDays` (default `14`) y `confirmGenerateOpen`.
   - Confirmación a través de `ConfirmModal` (variante `primary`) mostrando la cantidad de días y las fechas `desde` – `hasta`.
