# excel-reports Specification

## Purpose

Definir la generación y descarga de los dos reportes independientes en formato Excel (`.xlsx`) desde el panel docente: Reporte de Horarios y Clases, y Reporte de Pagos y Cuenta Corriente.

## Requirements

### Requirement: Reporte descargable de Horarios y Clases en Excel
El sistema SHALL generar y descargar un archivo `.xlsx` desde `/api/admin/reportes/horarios` (exclusivo para rol `admin`, con filtro opcional de fecha `from` y `to`) conteniendo los turnos y sesiones con fecha, horario, duración, turno, alumno, correo, WhatsApp, materia(s), grupo/tema, excepción manual y estado de confirmación o dictado.

#### Scenario: Docente descarga el reporte de Horarios y Clases
- **WHEN** el Administrador selecciona un rango de fechas (o todo el historial) en `/admin/reportes` y presiona "Descargar Reporte de Horarios y Clases (.xlsx)"
- **THEN** el servidor devuelve un archivo `.xlsx` válido con encabezados en español, formato legible y todas las clases del período solicitado

#### Scenario: Usuario no administrador intenta descargar un reporte
- **WHEN** un visitante sin sesión o un alumno autenticado solicita `/api/admin/reportes/horarios` o `/api/admin/reportes/cuenta-corriente`
- **THEN** el servidor rechaza la solicitud con código HTTP 401 o 403 sin exponer ningún dato

### Requirement: Reporte descargable de Pagos y Cuenta Corriente en Excel
El sistema SHALL generar y descargar un archivo `.xlsx` desde `/api/admin/reportes/cuenta-corriente` (exclusivo para rol `admin`, con filtro opcional de fecha `from` y `to`) organizado en dos hojas: **Resumen de Saldos** (por alumno) y **Libro Mayor** (historial cronológico de cargos y abonos con fecha, alumno, tipo, monto y nota).

#### Scenario: Docente descarga el reporte de Pagos y Cuenta Corriente
- **WHEN** el Administrador solicita el reporte de Pagos y Cuenta Corriente desde `/admin/reportes`
- **THEN** el servidor devuelve un archivo `.xlsx` con las dos hojas (*Resumen de Saldos* y *Libro Mayor*) con montos formateados numéricamente en la moneda configurada
