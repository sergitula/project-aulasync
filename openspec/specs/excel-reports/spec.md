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

### Requirement: Reporte Integral del Docente en Excel con 3 hojas y fórmulas dinámicas
El sistema SHALL ofrecer en `/admin/reportes` un tercer reporte descargable (`GET /api/admin/reportes/integral`) en formato `.xlsx` compuesto por tres hojas con fórmulas nativas de Excel (`Agenda Semanal` en grilla Lunes–Sábado con resumen de horas vía `COUNTIF`, `Alumnos y Pagos` con horas dictadas, modalidad, totales, saldo, estado de pago vía `IF` y último tema/notas, y `Panel Resumen` con indicadores vinculados vía `SUM`), manteniendo disponibles los dos reportes detallados existentes.

#### Scenario: Docente descarga el Reporte Integral del Docente
- **WHEN** el Administrador selecciona un rango de fechas en `/admin/reportes` y presiona descargar el Reporte Integral del Docente
- **THEN** el sistema genera un archivo `.xlsx` válido con las hojas `Agenda Semanal`, `Alumnos y Pagos` y `Panel Resumen`, con fórmulas funcionales y totales consistentes
