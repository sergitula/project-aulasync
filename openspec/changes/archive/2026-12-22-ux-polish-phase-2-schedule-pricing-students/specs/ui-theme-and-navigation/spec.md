## ADDED Requirements

### Requirement: Claridad operativa en `/horarios`, `/precios`, `Agenda` y `Alumnos` (Fase 2)
Las vistas principales de reserva y gestión operativa SHALL reducir el ruido visual y el scroll innecesario, usar filtros con `Todos` en primera posición y badges numéricos discretos, estructurar `Acciones por rango` en 2 pasos (selección de rango y acción con pestañas) y aplicar colores semánticos consistentes (ámbar para acciones reversibles, rojo para destructivas).

#### Scenario: Gestión operativa por rango y padrón de alumnos
- **WHEN** el docente abre `Acciones por rango` en Agenda o gestiona alumnos en `/admin/alumnos`
- **THEN** selecciona fechas y horas con atajos agrupados (Paso 1) y elige entre `Bloquear` (ámbar), `Cambiar cupo` (primario) o `Eliminar vacíos` (rojo) en Paso 2
- **AND** en Alumnos ve `Todos` primero con badges numéricos, teléfono formateado con enlace directo a WhatsApp y formulario de Alta manual con campos obligatorios marcados con `*` y botón `Cancelar`.
