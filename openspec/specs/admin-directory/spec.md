# admin-directory Specification

## Purpose

Definir las capacidades del panel docente para administrar el catálogo de materias dictadas y el padrón de alumnos, incluyendo el alta manual de alumnos sin cuenta Google previa y la edición de sus datos personales.

## Requirements

### Requirement: Administración de materias por el docente
El sistema SHALL permitir al Administrador crear nuevas materias, editar su nombre y activar o desactivar materias existentes desde el panel docente, impidiendo nombres duplicados.

#### Scenario: Docente agrega una nueva materia
- **WHEN** el Administrador ingresa un nombre de materia válido (por ejemplo, "Matemática") y guarda
- **THEN** la materia se registra como activa en el catálogo y queda disponible para nuevas reservas y asignaciones

#### Scenario: Docente desactiva una materia
- **WHEN** el Administrador desactiva una materia existente
- **THEN** la materia deja de mostrarse como opción para nuevas reservas de alumnos pero conserva su integridad en reservas históricas

### Requirement: Gestión y edición de alumnos por el docente
El sistema SHALL permitir al Administrador listar todos los alumnos registrados (indicando si tienen cuenta Google vinculada o si fueron creados manualmente), buscar por nombre o correo y editar Nombre real, Apellido y WhatsApp de cualquier alumno.

#### Scenario: Docente corrige datos personales de un alumno
- **WHEN** el Administrador edita el Nombre real, Apellido o número de WhatsApp de un alumno existente y guarda
- **THEN** los cambios se persisten en `public.profiles` con las mismas validaciones de formato del onboarding y se reflejan de inmediato en la vista del alumno

### Requirement: Alta manual de alumno sin cuenta Google previa
El sistema SHALL permitir al Administrador crear manualmente un perfil de alumno ("alumno de imprevisto") con Nombre real, Apellido, WhatsApp y correo electrónico opcional, quedando disponible de inmediato para asignarle turnos sin requerir login previo con Google.

#### Scenario: Docente crea un alumno manual con correo opcional
- **WHEN** el Administrador registra un nuevo alumno con Nombre real, Apellido, WhatsApp y opcionalmente un correo electrónico que no existe aún
- **THEN** se crea un perfil con rol `student`, `auth_user_id` nulo y `profile_completed = true`, listo para recibir inscripciones manuales y vincularse automáticamente si ese alumno inicia sesión luego con Google
