# admin-dashboard Specification

## Purpose

TBD - created by archiving change admin-dashboard-stats-and-slot-counter-fix. Update Purpose after archive.

## Requirements

### Requirement: Tablero de resumen docente con métricas operativas y financieras
El panel `/admin` SHALL presentar métricas operativas y financieras calculadas en servidor para la zona horaria configurada, junto con alertas de atención y próximas clases con contraste legible tanto en Modo Oscuro como en Modo Claro.

#### Scenario: KPIs de resumen y disponibilidad en horas
- **WHEN** el docente accede a `/admin`
- **THEN** visualiza 6 tarjetas KPI: clases de hoy (con desglose confirmadas/pendientes), disponibilidad de los próximos 7 días expresada en horas y franjas de 30 minutos excluyendo las franjas de hoy ya pasadas, clases dictadas del mes actual (sesiones y horas), ingresos cobrados del mes actual, saldo total pendiente a cobrar por alumnos y alumnos activos.

#### Scenario: Bloque de pendientes de atención y próximas clases
- **WHEN** existen alumnos pendientes de alta, clases pasadas sin cerrar (`booked`/`confirmed` con fecha/hora ya vencida) o alumnos con saldo deudor
- **THEN** `/admin` muestra el bloque "Pendientes de atención" con accesos directos a resolverlos, además de un bloque "Próximas clases" con hasta 5 sesiones futuras agrupadas por `session_group_id`.

#### Scenario: Contraste legible en bloque Pendientes de atención en Modo Oscuro
- **WHEN** el docente visualiza `/admin` en Modo Oscuro con clases pasadas sin cerrar o alumnos con saldo pendiente
- **THEN** las tarjetas de alerta utilizan fondos oscuros translúcidos con bordes y texto de alto contraste, evitando fondos claros lavados.

### Requirement: Contador visible en pestaña Agenda de turnos
La pestaña `Agenda de turnos` en `/admin/horarios` SHALL mostrar el recuento de franjas visibles según los filtros activos (`visibleSlots.length`) en lugar del total histórico crudo de 29 días.

#### Scenario: Coherencia del contador en Agenda de turnos
- **WHEN** el docente abre `/admin/horarios` con los turnos pasados ocultos por defecto
- **THEN** el número entre paréntesis en `Agenda de turnos (X)` coincide con las franjas visibles en pantalla y se actualiza dinámicamente al cambiar filtros de turno o visibilidad de pasados.
