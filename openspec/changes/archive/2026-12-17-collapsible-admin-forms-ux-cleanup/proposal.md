# Change: Simplificación visual con paneles desplegables en todo el Panel Docente

## Why
En varias pantallas del Panel Docente (`/admin/alumnos`, `/admin/cuenta-corriente`, `/admin/precios`, `/admin/horarios` Plantilla semanal y `/admin/reportes`), los formularios de creación o filtros extensos ocupan la primera pantalla de forma permanente y obligan a hacer scroll en celular antes de ver el listado principal de datos.

## What Changes
- **`/admin/alumnos` (`students-manager.tsx`)**: colapsar "Alta manual de alumno (de imprevisto)" detrás del botón desplegable **`+ Registrar alumno manual`** (cerrado por defecto).
- **`/admin/cuenta-corriente` (`ledger-admin-client.tsx`)**: colapsar "Registrar pago o abono flexible" detrás del botón desplegable **`+ Registrar pago / abono`** (cerrado por defecto).
- **`/admin/precios` (`pricing-manager.tsx`)**: colapsar "Publicar nueva tarifa o promoción" detrás del botón desplegable **`+ Nueva tarifa o promoción`** (cerrado por defecto si ya existen tarifas).
- **`/admin/horarios` → Plantilla semanal (`schedule-admin-client.tsx`)**: colapsar "Creador rápido por jornada" detrás del botón desplegable **`+ Agregar jornada a la plantilla`** (cerrado por defecto si ya existen bloques).
- **`/admin/reportes` (`reports-client.tsx`)**: compactar el selector de período en una barra de 1 línea con atajos rápidos y botón **`Fechas personalizadas`** que despliega los 2 inputs de fecha solo cuando se necesitan.

## Impact
- Affected specs: `ui-theme-and-navigation`.
- Affected code: `src/app/admin/alumnos/students-manager.tsx`, `src/app/admin/cuenta-corriente/ledger-admin-client.tsx`, `src/app/admin/precios/pricing-manager.tsx`, `src/app/admin/horarios/schedule-admin-client.tsx`, `src/app/admin/reportes/reports-client.tsx`. No requiere cambios en base de datos.
