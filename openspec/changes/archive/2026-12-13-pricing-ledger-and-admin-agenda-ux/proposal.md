# Proposal

## Why

Una vez operativos los turnos, cupos y notificaciones por correo, AulaSync necesita completar el circuito económico —cartelera pública de precios/promociones y cuenta corriente por movimientos (Libro Mayor)— junto con tres mejoras puntuales de usabilidad detectadas en el panel docente (conteo real por sesión, tabla configurable con datos del alumno y envío de recordatorio individual por reserva).

## What Changes

- **Cartelera de Precios y Promociones (`/precios` y `/admin/precios`)**:
  - Sección pública accesible para Invitados y Alumnos mostrando tarifas por clase, packs y promociones vigentes con sus condiciones.
  - Administración completa para el docente en `/admin/precios` (crear, editar, ordenar, activar/desactivar y marcar cuál es la tarifa base sugerida por hora `is_default_base_rate`).
- **Cuenta Corriente por Movimientos — Libro Mayor (`/admin/cuenta-corriente` y `/mi-cuenta`)**:
  - **Cargos únicamente por Clases Dictadas**: al marcar una sesión como **"Dictada"** (desde `/admin/horarios` o `/admin/cuenta-corriente`), el sistema precarga automáticamente el monto sugerido a partir de la tarifa base vigente proporcional a la duración de la sesión, permitiendo al docente editar libremente el importe final antes de confirmar (sin referencias públicas a descuentos particulares).
  - **Clases "No dictadas"**: el docente puede marcar una sesión como **"No dictada"** sin generar ningún cargo.
  - **Pagos flexibles**: carga de señas, abonos parciales, totales o pagos adelantados con fecha, monto y nota aclaratoria, más posibilidad de anular un movimiento erróneo.
  - **Transparencia para el Alumno (`/mi-cuenta`)**: detalle cronológico de clases dictadas, pagos realizados y saldo actual (pendiente a pagar, al día o saldo a favor).
- **Mejoras UX en Panel Docente y Agenda (`/admin` y `/admin/horarios`)**:
  - **Conteo real por sesión**: en `/admin`, el indicador de reservas activas cuenta sesiones únicas (`DISTINCT session_group_id`) en lugar de bloques individuales de 30 min.
  - **Vista Tabla docente configurable**: en `/admin/horarios`, cada celda muestra por defecto el nombre del alumno y permite tildar/destildar qué datos mostrar (Nombre, Materia, Grupo/Tema, Estado), persistiendo la preferencia en el navegador.
  - **Notificación individual por reserva**: botón **"Enviar recordatorio"** junto a cada sesión inscripta en el detalle de la franja (accesible tanto en Vista Lista como al hacer clic en una celda de la Vista Tabla).

## Capabilities

### New Capabilities
- `pricing-catalog`: Cartelera pública de tarifas, packs y promociones (`/precios`) y su administración docente (`/admin/precios`), incluyendo la marca única de tarifa base sugerida.
- `student-ledger`: Libro Mayor por alumno con cargos generados únicamente al marcar clases como `"Dictada"` (tarifa base editable), registro de `"No dictada"` sin cobro, pagos flexibles y vista de cuenta corriente para el alumno (`/mi-cuenta`) y docente (`/admin/cuenta-corriente`).
- `admin-agenda-ux`: Mejoras de operación en el panel docente: conteo por sesión única, Vista Tabla configurable con datos sensibles del alumno y envío individual de recordatorio por correo desde la tarjeta del turno.

### Modified Capabilities
<!-- Sin modificaciones destructivas sobre specs existentes. -->

## Impact

- **Base de datos (Supabase MCP)**: Nuevas RPCs `admin_mark_session_taught` (marca sesión `taught` y registra cargo atómico en `ledger_entries`), `admin_mark_session_not_taught` (marca `not_taught` sin cargo) y `admin_set_default_base_rate` (garantiza tarifa base única en `pricing_items`). Regeneración de `src/types/database.types.ts`.
- **Código Next.js (`src/`)**: Nuevas rutas `/precios`, `/mi-cuenta`, `/admin/precios`, `/admin/cuenta-corriente`, actualización de `/admin`, `/admin/horarios`, `src/components/app-navbar.tsx` y `src/lib/supabase/proxy.ts` (proteger `/mi-cuenta`).
- **Fuera de alcance en este cambio**: Exportación a Excel `.xlsx` (Cambio #5) y tests automatizados (etapa final).
