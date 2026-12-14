# Tasks

## 1. Base de datos y dependencia Excel

- [x] 1.1 Aplicar la migración `add_earnings_reset_at` en Supabase (`eivpfrshtylstydlxrpy`) agregando `earnings_reset_at timestamptz` a `public.app_settings` y regenerar `src/types/database.types.ts`. Verificar con `npx tsc --noEmit`.
- [x] 1.2 Instalar `exceljs` en `package.json` y verificar la instalación sin errores.

## 2. Panel de Ganancias, visibilidad completa en Cuenta Corriente y Marketing en `/precios`

- [x] 2.1 Actualizar `/admin/cuenta-corriente` (`page.tsx`, `actions.ts`, `ledger-admin-client.tsx`) para: (a) incluir cualquier perfil con movimientos en `ledger_entries` (marcando con etiqueta `Admin` si corresponde), (b) mostrar el panel de ganancias del período (Ganancias cobradas, Facturado del período, Pendiente global) y (c) agregar los botones **"Resetear ganancias"** (actualiza `earnings_reset_at = now()`) y **"Ver desde el inicio"**. Verificar con `npx tsc --noEmit`.
- [x] 2.2 Actualizar `/precios/page.tsx` para mostrar el listado de materias activas (`public.subjects`) y el bloque de modalidad de clases junto a las tarifas y promociones. Verificar con `npm run lint`.

## 3. Módulo de Reportes y Exportación a Excel (`.xlsx`)

- [x] 3.1 Implementar el Route Handler `src/app/api/admin/reportes/horarios/route.ts` (protegido para rol `admin`, con filtro opcional `from`/`to`) generando `aulasync-horarios-clases.xlsx` con sesiones agrupadas y columnas formateadas. Verificar con `npx tsc --noEmit`.
- [x] 3.2 Implementar el Route Handler `src/app/api/admin/reportes/cuenta-corriente/route.ts` (protegido para rol `admin`, con filtro opcional `from`/`to`) generando `aulasync-pagos-cuenta-corriente.xlsx` con dos hojas (*Resumen de Saldos* y *Libro Mayor*). Verificar con `npx tsc --noEmit`.
- [x] 3.3 Implementar la página `/admin/reportes` (`page.tsx` + `reports-client.tsx`) con selector rápido de fechas y descargas independientes para ambos reportes, y sumar el enlace `Reportes` en `src/components/app-navbar.tsx` y `/admin/page.tsx`. Verificar con `npx tsc --noEmit`, `npm run lint` y `npm run build`.

## 4. Verificación manual con el usuario

- [x] 4.1 Verificar junto al usuario en `localhost:3000`: materias visibles en `/precios`, panel de ganancias + botón "Resetear ganancias" y visibilidad de cuentas en `/admin/cuenta-corriente`, y descarga/apertura de los dos archivos `.xlsx` desde `/admin/reportes`.

## Workflow follow-up

- Una vez aprobada e implementada la totalidad de las tareas, archivar el cambio `excel-reports-earnings-and-pricing-marketing` con OpenSpec.
- Con los 5 cambios base completados, pasar a la fase final de **tests automatizados** junto con el usuario.
