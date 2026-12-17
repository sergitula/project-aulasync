## ADDED Requirements

### Requirement: Paneles de herramientas desplegables y paleta de colores diferenciada por alumno en Agenda
El sistema SHALL mostrar colapsados por defecto los paneles "Agregar franja puntual" y "Acciones por rango" detrás de botones desplegables destacados en `/admin/horarios` para priorizar la agenda en pantallas móviles, y SHALL asignar colores distintivos de alto contraste por alumno en el pill de horario/duración, borde de reserva y celdas de la Vista Tabla.

#### Scenario: Docente abre /admin/horarios desde el celular con varios alumnos inscriptos
- **WHEN** el Administrador ingresa a `/admin/horarios`
- **THEN** visualiza la agenda inmediatamente sin formularios abiertos bloqueando la pantalla, puede desplegar "Agregar franja puntual" o "Acciones por rango" en un clic, y distingue a cada alumno por su color asignado con el rango horario legible en ambos temas
