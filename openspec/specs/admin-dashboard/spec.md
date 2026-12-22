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

### Requirement: Notificación rápida con tres estados en Próximas clases
En `/admin`, cada fila del bloque "Próximas clases" SHALL distinguir los estados `Sin notificar`, `Esperando confirmación` y `Confirmado ✓`, permitiendo enviar o reenviar el recordatorio al alumno en un clic y deshabilitando el botón cuando la clase ya está confirmada.

#### Scenario: Docente notifica a un alumno desde Próximas clases
- **WHEN** el docente hace clic en "Notificar alumno" en una sesión pendiente del bloque "Próximas clases"
- **THEN** se envía el correo de confirmación, el estado visual pasa a "Esperando confirmación" y cuando el alumno confirma queda en "Confirmado ✓" con el botón deshabilitado.

### Requirement: Apartado dedicado /admin/configuracion y notificaciones al docente
La configuración global, las notificaciones a alumnos y las nuevas notificaciones al docente SHALL residir en `/admin/configuracion`, dejando `/admin/horarios` enfocado en Agenda y Plantilla semanal.

#### Scenario: Aviso instantáneo al docente y recordatorio previo configurable
- **WHEN** un alumno reserva o cancela un turno y `teacher_notify_on_booking_changes` está activo
- **THEN** el sistema envía un correo inmediato al `teacher_notification_email` configurado (destacando urgencia si es para hoy/próximas 12 h), y el endpoint `/api/cron/send-confirmations` procesa tanto recordatorios automáticos de alumnos como recordatorios previos del docente.

### Requirement: Semáforo de urgencia y filtro Solo hoy por defecto en Próximas clases
El bloque "Próximas clases" en `/admin` SHALL mostrar por defecto únicamente las clases de hoy (`Solo hoy`), permitiendo alternar a `Todas`, y resaltar visualmente cada clase según urgencia (`HOY · URGENTE` en rojo/coral para clases de hoy sin confirmar o a menos de 2 horas, `HOY` en ámbar para el resto de hoy, y neutro/celeste para días posteriores).

#### Scenario: Docente abre /admin con clases de hoy y de mañana
- **WHEN** el docente ingresa a `/admin`
- **THEN** el filtro `Solo hoy` está activo por defecto, las clases urgentes de hoy muestran borde y badge rojo `HOY · URGENTE`, y al cambiar a `Todas` se muestran también las de días futuros con color diferenciador.

### Requirement: Pestaña dedicada Historial de notificaciones con filtros en /admin/configuracion
El apartado `/admin/configuracion` SHALL incluir una pestaña `Historial de notificaciones` a la derecha de `Configuración global` que unifique los correos enviados a alumnos y al docente, con filtros por destinatario, tipo de aviso, estado y buscador.

#### Scenario: Docente filtra el historial unificado de notificaciones
- **WHEN** el docente abre la pestaña "Historial de notificaciones" y filtra por destinatario "Docente" o "Alumnos", tipo o estado
- **THEN** se muestran únicamente los registros coincidentes con su etiqueta de destinatario y tipo de aviso.

### Requirement: Estado real del servicio automático con tooltip y limpieza UX en `/admin/configuracion`
La pantalla `/admin/configuracion` SHALL mostrar el estado en tiempo real del servicio automático basado en `app_settings.last_cron_run_at` con un tooltip explicativo en lenguaje simple, deshabilitar campos de antelación cuando no apliquen (Modo Manual o recordatorio docente desactivado) y presentar etiquetas limpias sin paréntesis técnicos redundantes.

#### Scenario: Consulta del estado del servicio automático y cambio a Modo Manual
- **WHEN** el docente ingresa a `/admin/configuracion`
- **THEN** visualiza en la cabecera la píldora de modo (`Automático` en esmeralda o `Manual` en ámbar) junto a la píldora de estado real del servicio automático (`Activo`, `Sin chequeo reciente` o `Pendiente`) con tooltip explicativo al pasar el cursor o tocar
- **AND** al seleccionar modalidad `Manual`, el campo de antelación de alumnos se deshabilita con explicación clara y no bloquea el guardado.
