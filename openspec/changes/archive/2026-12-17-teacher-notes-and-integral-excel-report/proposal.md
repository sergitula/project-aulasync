# Change: Notas privadas del docente en Alumnos y Reporte Integral Excel de 3 hojas

## Why
El docente trabaja habitualmente con una planilla Excel de 3 hojas (`Agenda Semanal` en formato grilla visual, `Alumnos y Pagos` con horas dictadas, modalidad, estado de pago y último tema/notas, y `Panel Resumen` con KPIs semanales y facturación). AulaSync ya registra casi todos estos datos, pero falta:
1. Un campo privado de **Nivel / Notas del docente** en la ficha del alumno (`/admin/alumnos`) para anotaciones pedagógicas que no ve el alumno.
2. Un **3er reporte descargable en `/admin/reportes`** ("Reporte Integral del Docente `.xlsx`") que genere esas 3 hojas con fórmulas dinámicas de Excel (`SUM`, `COUNTIF`, `IF`) y diseño profesional, conservando los 2 reportes detallados actuales.

## What Changes
- **Base de datos (Supabase + patch incremental `supabase/prod-patch-change-14.sql`)**:
  - Agregar columna `teacher_notes text` en `public.profiles` (solo editable/visible en el panel docente).
- **Padrón de alumnos (`/admin/alumnos`)**:
  - Incorporar campo opcional **Nivel / Notas privadas (solo docente)** tanto en el alta manual como en la edición del alumno, y mostrar un resumen discreto en la fila del padrón.
- **Reportes Excel (`/admin/reportes` y `/api/admin/reportes/integral`)**:
  - Nuevo endpoint `GET /api/admin/reportes/integral?from=...&to=...` que genera un archivo `.xlsx` con 3 hojas:
    1. **`Agenda Semanal`**: grilla horaria por bloques con `Horario`, `Turno`, columnas `Lunes` a `Sábado` (de la semana de `from`), celdas coloreadas (`Disponible`, `Clase: [Alumno]`, `Pendiente: [Alumno]`, `Bloqueado`) y fila de resumen automático con fórmulas `COUNTIF(...) * 0.5` para horas confirmadas, pendientes y disponibles.
    2. **`Alumnos y Pagos`**: `Alumno`, `Materias`, `Modalidad`, `Horas Dadas`, `Total a Cobrar ($)`, `Monto Pagado ($)`, `Saldo Pendiente ($)` (`=E-F`), `Estado de Pago` (`=IF(...)`) y `Último Tema Visto / Notas` (combinando el último `topic` dictado y `teacher_notes`), más fila de `TOTALES` con `SUM`.
    3. **`Panel Resumen`**: KPIs vinculados con fórmulas a las hojas anteriores (*Horas Semanales Confirmadas*, *Horas Semanales Disponibles*, *Total Facturado*, *Total Cobrado*, *Saldo Pendiente*) y tabla de distribución de horas por día (`Lunes` a `Sábado`).
  - Agregar la tarjeta de descarga **"3. Reporte Integral del Docente (3 hojas)"** en `/admin/reportes`.

## Impact
- Affected specs: `excel-reports`, `student-lifecycle`.
- Affected code: `src/app/admin/alumnos/*`, `src/app/admin/reportes/reports-client.tsx`, `src/app/api/admin/reportes/integral/route.ts`, `src/types/database.types.ts`, `supabase/prod-patch-change-14.sql`.
