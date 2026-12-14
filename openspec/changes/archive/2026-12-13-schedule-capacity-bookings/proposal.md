# Proposal

## Why

Con la base de datos inicial, la autenticación con Google y el onboarding completados en el Cambio #1, la plataforma necesita ahora habilitar el núcleo operativo del docente y los alumnos: administrar materias, alumnos, plantillas semanales de horarios, modalidades de cupo ("Cambio de Chip" vs. cupo mixto), excepciones manuales y la grilla pública/autenticada de disponibilidad y reservas.

## What Changes

- **Gestión de Alumnos y Materias (Panel Docente)**:
  - Alta, edición y activación/desactivación de materias (`subjects`) desde `/admin/materias`.
  - Listado, creación manual de alumnos ("de imprevisto" sin cuenta Google previa) y edición de Nombre real, Apellido y WhatsApp de cualquier alumno desde `/admin/alumnos`.
- **Plantilla Semanal, Franjas Horarias y Cupos Configurables**:
  - Configuración global de modalidad de cupo por defecto (`strict` / `mixed`), límite de cupo mixto, zona horaria y moneda en `app_settings`.
  - Administración de plantilla semanal recurrente (`schedule_templates`, turnos mañana y tarde) y generación automática de franjas concretas (`schedule_slots`) por rango de fechas sin duplicados.
  - Creación de franjas puntuales, sobrescritura de cupo por franja y bloqueo/deshabilitación de turnos (cancelando reservas activas con `cancelled_by_admin` y dejando el punto de integración listo para los correos del Cambio #3).
- **Grilla Pública de Disponibilidad, Regla "Cambio de Chip" y Reservas**:
  - Grilla en tiempo real en `/horarios` accesible para Invitados y Alumnos, exponiendo únicamente disponibilidad agregada sin datos personales de otros alumnos.
  - Validación atómica en PostgreSQL (RPC con bloqueo por fila) de la regla base "Cambio de Chip" (1 alumno por franja o mismo grupo/curso + misma materia + mismo tema) y del modo mixto configurable.
  - Acción directa del docente para incorporar manualmente un "alumno de imprevisto" por excepción (`is_admin_exception = true`) aunque la franja esté ocupada o completa.
  - Vista `/mis-clases` para que el alumno consulte sus turnos y pueda cancelar una reserva futura liberando el cupo al instante.

## Capabilities

### New Capabilities
- `admin-directory`: Gestión docente de materias y alumnos (listado, alta manual de alumnos sin cuenta Google previa y edición de datos personales).
- `schedule-management`: Configuración global de cupos, plantilla semanal recurrente (mañana/tarde), generación de franjas por fecha, ajuste de cupo por franja y bloqueo/suspensión de turnos.
- `slot-booking-and-capacity`: Consulta pública anónima de disponibilidad horaria, reservas atómicas con regla "Cambio de Chip" y modo mixto, incorporación manual por excepción docente y cancelación de reservas por el alumno.

### Modified Capabilities
<!-- Sin cambios de requisitos sobre las capacidades existentes del Cambio #1. -->

## Impact

- **Base de datos (Supabase MCP)**: Nueva migración agregando índice único anti-duplicado de franjas (`schedule_slots` por fecha/inicio/fin) y funciones RPC atómicas y seguras (`get_public_schedule_availability`, `book_slot`, `admin_add_booking`, `cancel_own_booking`, `admin_block_slot`). Regeneración de `src/types/database.types.ts`.
- **Código Next.js (`src/`)**: Nuevas rutas `/horarios`, `/mis-clases`, `/admin/materias`, `/admin/alumnos`, `/admin/horarios`, navegación compartida y Server Actions asociadas.
- **Fuera de alcance en este cambio**: Envío automático de correos electrónicos (Cambio #3), cartelera de precios y cuenta corriente / Libro Mayor (Cambio #4), exportación a Excel (Cambio #5) y tests automatizados (etapa final).
