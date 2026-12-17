# Proposal: Estadísticas enriquecidas en Resumen docente y corrección de contadores de agenda

## Why
- El contador `Agenda de turnos (X)` en `/admin/horarios` mostraba `slots.length`, que incluye 29 días (desde 7 días atrás ocultos + bloqueados + 21 días adelante), generando un número mucho mayor al visible y distinto al del Resumen (`/admin`).
- La tarjeta "Turnos habilitados (7 días)" en `/admin` mostraba franjas de 30 min sin indicar horas equivalentes y contaba franjas de hoy ya pasadas.
- El Resumen del docente (`/admin`) solo tenía 4 tarjetas básicas y requería entrar a varias secciones para ver las clases del día, ingresos del mes, saldos pendientes y clases sin cerrar.

## What Changes
1. **Contador coherente en Agenda (`/admin/horarios`)**: mostrar `visibleSlots.length` en la pestaña `Agenda de turnos (X)` para reflejar las franjas realmente visibles según los filtros activos.
2. **Resumen docente (`/admin`) enriquecido**:
   - 6 tarjetas KPI: Clases de hoy (confirmadas/pendientes), Disponibilidad próx. 7 días (en horas + franjas futuras), Clases dictadas este mes (sesiones + horas), Ingresos del mes (`$`), Saldo pendiente total a cobrar (`$`), Alumnos activos.
   - Bloque **Pendientes de atención** (visible solo si hay alertas): alumnos esperando alta docente, clases pasadas sin cerrar (`Reservado`/`Confirmado` ya vencidas), y top 3 alumnos con mayor saldo pendiente.
   - Bloque **Próximas clases**: próximas 5 sesiones activas (fecha, rango horario completo, alumno, materia, modalidad y estado) con enlace a la Agenda.
   - Accesos rápidos compactos a las 6 secciones del panel.
3. Sin cambios de base de datos ni migraciones.

## Impact
- `src/app/admin/horarios/schedule-admin-client.tsx`
- `src/app/admin/page.tsx`
