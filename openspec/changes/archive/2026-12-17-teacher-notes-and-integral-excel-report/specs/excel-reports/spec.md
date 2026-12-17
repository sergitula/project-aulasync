## ADDED Requirements

### Requirement: Reporte Integral del Docente en Excel con 3 hojas y fórmulas dinámicas
El sistema SHALL ofrecer en `/admin/reportes` un tercer reporte descargable (`GET /api/admin/reportes/integral`) en formato `.xlsx` compuesto por tres hojas con fórmulas nativas de Excel (`Agenda Semanal` en grilla Lunes–Sábado con resumen de horas vía `COUNTIF`, `Alumnos y Pagos` con horas dictadas, modalidad, totales, saldo, estado de pago vía `IF` y último tema/notas, y `Panel Resumen` con indicadores vinculados vía `SUM`), manteniendo disponibles los dos reportes detallados existentes.

#### Scenario: Docente descarga el Reporte Integral del Docente
- **WHEN** el Administrador selecciona un rango de fechas en `/admin/reportes` y presiona descargar el Reporte Integral del Docente
- **THEN** el sistema genera un archivo `.xlsx` válido con las hojas `Agenda Semanal`, `Alumnos y Pagos` y `Panel Resumen`, con fórmulas funcionales y totales consistentes
