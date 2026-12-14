# Design

## Context

AulaSync ya cuenta con los 4 módulos previos operativos: base de datos + Google Auth + onboarding (Cambio #1), horarios/plantillas/reservas multi-bloque/múltiples materias (Cambio #2), notificaciones por correo electrónico (Cambio #3) y cartelera de precios + cuenta corriente (Cambio #4). Ver `proposal.md` para la motivación y el alcance del Cambio #5.

## Goals / Non-Goals

**Goals:**
- Implementar la generación de archivos Excel (`.xlsx`) en Node.js usando `exceljs` para los dos reportes independientes exigidos por la especificación base, protegidos con validación de rol `admin` en el servidor.
- Incorporar un panel de ganancias del período en `/admin/cuenta-corriente` con corte de caja no destructivo (`app_settings.earnings_reset_at`) y visibilidad de perfiles `admin` que tengan movimientos en `ledger_entries`.
- Enriquecer `/precios` con el listado de materias activas (`public.subjects`) y la modalidad de clases para que funcione como página de presentación completa para invitados y alumnos.

**Non-Goals:**
- Exportación a PDF o envío automático de reportes por email.
- Tests automatizados (reservados para la etapa final una vez completado este cambio).

## Decisions

### 1. Columna `earnings_reset_at` en `public.app_settings`
- Migración `add_earnings_reset_at`:
  - `ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS earnings_reset_at timestamptz;`
- Cuando `earnings_reset_at IS NULL`, el período de ganancias abarca todo el historial.
- Cuando el docente ejecuta **"Resetear ganancias"** (`resetEarningsPeriodByAdmin`), se actualiza `earnings_reset_at = now()`, poniendo en `$0` el contador de **Ganancias cobradas del período** y **Facturado del período** sin borrar ni modificar un solo registro de `ledger_entries`.
- También se ofrece un botón secundario **"Ver desde el inicio"** (`earnings_reset_at = null`) si el docente quiere volver a ver el acumulado histórico total.

### 2. Visibilidad de perfiles con movimientos en `/admin/cuenta-corriente`
- En `/admin/cuenta-corriente/page.tsx` se consultan:
  - Todos los perfiles con `role = 'student'`, más cualquier perfil cuyo `id` aparezca en `entries` (aunque su rol sea `admin`), mostrando una etiqueta discreta `Admin` junto al nombre si `role === 'admin'`.
- De esta forma, si el docente realizó pruebas reservando y marcando clases propias como `"Dictada"`, puede verlas, saldarlas o anularlas desde el mismo Libro Mayor sin discrepancias con `/mi-cuenta`.

### 3. Reportes Excel (`.xlsx`) con `exceljs` en Route Handlers
- Se instalará `exceljs` (generador puro en Node.js con excelente soporte para múltiples hojas, anchos de columna, negritas y formatos numéricos/moneda).
- Ambos Route Handlers validan sesión y rol `admin` mediante `createClient()` + consulta a `profiles` (`401` si no hay sesión, `403` si `role !== 'admin'`):
  - **`GET /api/admin/reportes/horarios?from=YYYY-MM-DD&to=YYYY-MM-DD`**:
    - Consulta `bookings` con joins a `schedule_slots`, `profiles` y `subjects`, filtrando opcionalmente por `slot_date` en `[from, to]`.
    - Agrupa bloques contiguos por `session_group_id` + `status` para emitir filas limpias por sesión (Fecha, Inicio, Fin, Duración, Turno, Alumno, Correo, WhatsApp, Materia(s), Grupo, Tema, Excepción, Estado).
    - Responde con `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` y `Content-Disposition: attachment; filename="aulasync-horarios-clases.xlsx"`.
  - **`GET /api/admin/reportes/cuenta-corriente?from=YYYY-MM-DD&to=YYYY-MM-DD`**:
    - Construye un libro con **2 hojas**:
      1. **`Resumen de Saldos`**: Alumno, Rol, Correo, WhatsApp, Total Clases Dictadas, Total Pagos, Saldo Actual y Estado (`Debe`, `Al día`, `Saldo a favor`).
      2. **`Libro Mayor`**: Fecha, Alumno, Tipo (`Clase dictada` / `Pago / Abono`), Monto y Nota aclaratoria (filtrado por `from`/`to` si se especifica).
    - Responde con `Content-Disposition: attachment; filename="aulasync-pagos-cuenta-corriente.xlsx"`.
- Página **`/admin/reportes`**: interfaz limpia con presets rápidos de fechas (*Todo el historial*, *Este mes*, *Últimos 30 días* o rango personalizado) y dos tarjetas independientes con botones de descarga directa para cada `.xlsx`.

### 4. Cartelera comercial completa en `/precios`
- En `/precios/page.tsx` se consultan también las materias activas (`subjects` donde `is_active = true`, ordenadas alfabéticamente) y se muestran en una sección destacada *"Materias que dictamos"* antes de las tarjetas de tarifas/packs/promociones, junto a un resumen claro de modalidad de clases (*clases personalizadas, reserva online sin seña, recordatorios por correo y cobro solo por clases dictadas*).

## Risks / Trade-offs

- **Tamaño de `exceljs` en el bundle** → `exceljs` solo se importa dentro de Route Handlers de servidor (`/api/admin/reportes/*`), por lo que tiene **0 KB** de impacto en el bundle JavaScript del cliente.

## Migration Plan

1. Aplicar migración `add_earnings_reset_at` vía Supabase MCP y regenerar `src/types/database.types.ts`.
2. Instalar `exceljs`.
3. Implementar `/api/admin/reportes/horarios`, `/api/admin/reportes/cuenta-corriente`, `/admin/reportes`, panel de ganancias + visibilidad completa en `/admin/cuenta-corriente`, materias en `/precios` y enlaces en navbar/dashboard.
4. Validar con `npx tsc --noEmit`, `npm run lint` y `npm run build`.
