# Proposal: Cuenta corriente (pagos adelantados y deudas previas), switch Vista Docente/Alumno y pulido de Agenda

## Why
- El docente necesita registrar formalmente **pagos adelantados / señas** (destacando el saldo a favor que se descuenta automáticamente con cada clase dictada) y **deudas previas** (haberes faltantes anteriores al registro en la plataforma).
- El docente/administrador necesita poder alternar en 1 clic entre **Vista Docente** y **Vista Alumno** desde el menú de su perfil para comprobar exactamente qué ve un alumno sin perder sus permisos reales.
- En `/admin/horarios`, `Fecha desde` aún permitía seleccionar fechas pasadas y la sección "Generar turnos desde la plantilla" tenía botones y chips desalineados.

## What Changes
1. **Cuenta Corriente (`/admin/cuenta-corriente` y `/mi-cuenta`)**:
   - Tipo explícito de pago (`Pago normal` vs `Pago adelantado / Seña`) y destaque claro del **Saldo a favor**.
   - Botón desplegable **`Registrar deuda previa / cargo manual`** para cargar saldos pendientes anteriores a la plataforma (`entry_type = 'charge'`, `booking_id = null`).
2. **Switch Vista Docente / Vista Alumno**:
   - Cookie HTTP controlada por Server Action (solo para usuarios con `role === 'admin'`), accesible desde el desplegable del perfil en el navbar.
   - Permite probar `/horarios`, `/mis-clases` y `/mi-cuenta` exactamente como alumno y volver a Vista Docente en 1 clic.
3. **Pulido de Agenda y Plantilla semanal (`/admin/horarios`)**:
   - Agregar `min={todayIso}` en `Fecha desde` y en el formulario de franja puntual.
   - Reordenar y alinear limpiamente el bloque "Generar turnos desde la plantilla" y separar el botón `Vaciar plantilla completa` en la barra superior de la pestaña.

## Impact
- 0 cambios de base de datos.
- Solo en rama `main` (sin desplegar a `production`).
