## ADDED Requirements

### Requirement: Tablas oscuras legibles, hovers consistentes y re-registro seguro tras eliminación de alumno (Fase 4)
El sistema MUST garantizar contraste correcto en modo oscuro para tablas y estados `:hover`, permitir el re-registro limpio vía Google de un alumno previamente eliminado sin errores de perfil inexistente, y mantener coherencia visual en pestañas segmentadas, tarjetas de reportes seleccionables y formularios de configuración.

#### Scenario: Separador Mañana/Tarde condicionado al filtro de turno
- **WHEN** el usuario visualiza la Vista Tabla en `/horarios` o `/admin/horarios`
- **THEN** la columna izquierda `Horario` es siempre legible con fondo oscuro armonizado, el pie de tabla no muestra fondos claros en modo oscuro, y el separador `Turno tarde` aparece únicamente cuando el filtro activo es `Todos los turnos` y existen franjas de ambos turnos.

#### Scenario: Alumno eliminado con Google vuelve a iniciar sesión
- **WHEN** un docente elimina un alumno sin historial vinculado a Google y esa persona vuelve a ingresar con Google y completa `/onboarding`
- **THEN** `deleteStudentByAdmin` limpia el usuario de Auth cuando el cliente service-role está disponible y `completeOnboarding` crea automáticamente el perfil con `can_book = false` si no existiera, guardando sus datos sin errores.

#### Scenario: Reportes seleccionables y Configuración unificada
- **WHEN** el docente opera en `/admin/reportes` y `/admin/configuracion`
- **THEN** en Reportes puede seleccionar cualquiera de las 3 tarjetas y descargar mediante un único botón primario centrado debajo; en Configuración → Alumnos oculta la antelación en modo Manual, guarda preferencias y avisos manuales con un solo botón `Guardar cambios`, separa claramente las dos opciones de envío manual, y en Docente/Global distribuye los campos sin espacio vacío sobrante.
