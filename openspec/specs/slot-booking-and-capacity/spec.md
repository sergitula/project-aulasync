# slot-booking-and-capacity Specification

## Purpose

Definir la consulta pública de disponibilidad horaria sin exposición de datos personales, la lógica de reservas atómicas bajo regla "Cambio de Chip" o cupo mixto, la incorporación manual por excepción del docente y la cancelación de reservas por parte del alumno.

## Requirements

### Requirement: Grilla pública de disponibilidad sin exposición de datos personales
El sistema SHALL mostrar a Invitados y Alumnos la disponibilidad horaria en tiempo real en dos vistas intercambiables (**Vista Lista** y **Vista Tabla semanal tradicional** por día y hora), indicando el estado de cada franja sin revelar nunca nombres, correos ni WhatsApp de otros alumnos.

#### Scenario: Invitado consulta la grilla en vista lista o vista tabla
- **WHEN** un usuario sin sesión abre `/horarios` y alterna entre Vista Lista y Vista Tabla
- **THEN** visualiza las franjas futuras con su estado de disponibilidad y un llamado a iniciar sesión para reservar, sin recibir ningún dato personal de alumnos inscriptos

### Requirement: Inscripción de alumno respetando regla "Cambio de Chip" y modo mixto
El sistema SHALL validar atómicamente en base de datos cada solicitud de reserva de un alumno autenticado con perfil completado, aplicando la regla efectiva de la franja (heredada de `app_settings` o sobrescrita en la franja) y rechazando duplicados o turnos bloqueados.

#### Scenario: Reserva exitosa de duración flexible (uno o varios bloques contiguos, con una o más materias)
- **WHEN** un alumno autenticado selecciona una franja futura disponible como inicio, elige la duración deseada (por ejemplo 30 min, 1 h, 1 h 30, 2 h o 3 h) y asigna una materia para toda la sesión o divide materias por tramo, y confirma
- **THEN** el sistema valida y reserva atómicamente todos los bloques contiguos bajo un mismo `session_group_id` con la materia correspondiente a cada bloque y actualiza la disponibilidad inmediatamente

#### Scenario: Compartir franja bajo regla "Cambio de Chip" (mismo grupo, materia y tema)
- **WHEN** una franja en modo `strict` ya tiene un alumno inscripto con materia M, grupo G (no vacío) y tema T, y otro alumno solicita inscribirse con la misma materia M, el mismo grupo G y el mismo tema T
- **THEN** el sistema permite compartir la franja y registra la nueva reserva

#### Scenario: Rechazo bajo regla "Cambio de Chip" con distinta materia o distinto tema
- **WHEN** una franja en modo `strict` ya está ocupada y otro alumno intenta inscribirse con una materia diferente, sin grupo coincidente o con un tema diferente
- **THEN** el sistema rechaza la reserva con un mensaje claro explicando que la franja está reservada para otra clase

#### Scenario: Reserva en franja con modalidad mixta habilitada
- **WHEN** una franja tiene modalidad efectiva `mixed` con cupo máximo N y menos de N reservas activas
- **THEN** el sistema permite inscribirse a un alumno aunque elija una materia o tema distinto al de otros alumnos en esa franja, y rechaza nuevas inscripciones al alcanzar N

### Requirement: Excepción manual del docente ("Alumno de imprevisto")
El sistema SHALL permitir al Administrador incorporar manualmente a cualquier alumno en una franja horaria como excepción (`is_admin_exception = true`), aun cuando la franja esté ocupada con otra materia o haya alcanzado su cupo configurado.

#### Scenario: Docente agrega un alumno de imprevisto a una franja completa
- **WHEN** el Administrador selecciona una franja ya ocupada en modo `strict` (o completa en modo `mixed`), elige un alumno, una materia y activa la incorporación por excepción
- **THEN** el sistema registra la reserva con `is_admin_exception = true` y la muestra identificada en el detalle de la franja del panel docente

### Requirement: Consulta y cancelación de reservas del alumno
El sistema SHALL ofrecer al alumno autenticado la cancelación de sus sesiones futuras activas tanto desde `/mis-clases` como directamente desde `/horarios` (en Vista Lista y Vista Tabla), liberando todos los bloques de la sesión al instante en la grilla pública.

#### Scenario: Alumno cancela una sesión futura
- **WHEN** un alumno autenticado cancela una de sus sesiones futuras activas desde `/mis-clases`
- **THEN** todos los bloques vinculados a ese `session_group_id` pasan a estado `cancelled_by_student` con `cancelled_at` registrado y quedan disponibles inmediatamente en la grilla pública

#### Scenario: Alumno cancela por error su reserva directamente desde `/horarios`
- **WHEN** un alumno autenticado visualiza un bloque marcado como suyo (`Ya reservaste` / `Tu turno`) en `/horarios` (Vista Lista o Vista Tabla) y selecciona "Cancelar mi reserva"
- **THEN** todos los bloques de esa sesión (`session_group_id`) pasan a `cancelled_by_student` y la grilla actualiza la disponibilidad al instante sin salir de `/horarios`

### Requirement: Modalidad Presencial o Virtual, aviso de confirmación obligatoria y visualización de datos propios en /horarios
El sistema SHALL permitir seleccionar la modalidad **Presencial** o **Virtual** al reservar una clase, SHALL mostrar un aviso destacado en `/horarios` indicando que la confirmación de reservas es obligatoria (notificada por correo electrónico o confirmable por WhatsApp), y SHALL permitir al alumno autenticado configurar mediante checkboxes qué datos propios (`Materia`, `Modalidad`, `Tema / Grupo`) visualizar en sus turnos reservados sin exponer jamás datos personales de otros alumnos.

#### Scenario: Alumno reserva clase virtual y configura qué datos ver en sus turnos
- **WHEN** un alumno autenticado reserva un horario seleccionando modalidad `Virtual` y activa los checkboxes `Materia` y `Modalidad` en `/horarios`
- **THEN** la reserva queda guardada con modalidad `Virtual`, se visualiza el aviso de confirmación obligatoria y sus celdas "Tu turno ×" muestran su materia y modalidad sin exponer información de otros alumnos
