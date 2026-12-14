# Proposal

## Why

Para completar todos los módulos funcionales de la especificación base de AulaSync antes de la etapa final de pruebas, el docente necesita descargar los dos reportes independientes en formato Excel (`.xlsx`), contar con un panel de ganancias con reseteo seguro por período en `/admin/cuenta-corriente` (incluyendo visibilidad de movimientos propios/prueba) y mostrar el listado de materias activas en `/precios` para una cartelera comercial completa.

## What Changes

- **Módulo de Reportes y Exportación a Excel (`.xlsx`) en `/admin/reportes`**:
  - Interfaz docente con filtro opcional por rango de fechas (*Todo el historial*, *Este mes*, *Últimos 30 días* o rango personalizado `Desde` → `Hasta`).
  - **Reporte 1 — Horarios y Clases (`.xlsx`)** (`/api/admin/reportes/horarios`): turnos agrupados por sesión con fecha, horario, duración, turno, alumno, correo, WhatsApp, materia(s), grupo/tema, indicador de excepción manual y estado (Reservada, Confirmada, Cancelada, Dictada, No dictada).
  - **Reporte 2 — Pagos y Cuenta Corriente (`.xlsx`)** (`/api/admin/reportes/cuenta-corriente`): libro con 2 hojas (*Resumen de Saldos por Alumno* + *Libro Mayor de Movimientos*) con formato de moneda y encabezados claros.
- **Panel de Ganancias con reseteo seguro y visibilidad completa en `/admin/cuenta-corriente`**:
  - Columna `earnings_reset_at` en `public.app_settings` para marcar cortes de período sin eliminar ni alterar jamás los movimientos o saldos de los alumnos.
  - Tres indicadores en la cabecera de `/admin/cuenta-corriente`: **Ganancias cobradas del período**, **Facturado del período** y **Pendiente total a cobrar hoy**, junto con el botón **"Resetear ganancias"** (con confirmación rápida).
  - Visibilidad en la tabla de saldos de todos los alumnos (`role = 'student'`) más cualquier perfil con movimientos registrados en `ledger_entries` (incluyendo pruebas del rol `admin`, identificadas con una etiqueta discreta).
- **Cartelera comercial completa en `/precios`**:
  - Incorporación del listado de **materias activas** (`public.subjects`) y bloque de modalidad de trabajo en `/precios` para invitados y alumnos.

## Capabilities

### New Capabilities
- `excel-reports`: Generación y descarga en servidor (Node.js + `exceljs`) de los dos reportes independientes en formato `.xlsx` (Horarios/Clases y Pagos/Cuenta Corriente) protegidos para rol `admin`, con filtros de fecha desde `/admin/reportes`.

### Modified Capabilities
- `student-ledger`: Agrega panel de ganancias con corte/reseteo seguro por período (`earnings_reset_at`) sin afectar saldos de alumnos, y visibilidad en `/admin/cuenta-corriente` de cualquier perfil con movimientos en `ledger_entries`.
- `pricing-catalog`: Agrega la visualización del listado de materias activas y modalidad de clases en la cartelera pública `/precios`.

## Impact

- **Base de datos (Supabase MCP)**: Migración mínima agregando `earnings_reset_at timestamptz` a `public.app_settings` y regeneración de `src/types/database.types.ts`.
- **Dependencias**: Instalación de `exceljs` para generación nativa de archivos `.xlsx` en Node.js.
- **Código Next.js (`src/`)**: Nuevas rutas `/admin/reportes`, `/api/admin/reportes/horarios/route.ts`, `/api/admin/reportes/cuenta-corriente/route.ts`, actualizaciones en `/admin/cuenta-corriente`, `/precios`, `/admin` y `src/components/app-navbar.tsx`.
- **Fuera de alcance en este cambio**: Tests automatizados (se abordarán en la etapa final junto con el usuario una vez que toda la app esté cerrada).
