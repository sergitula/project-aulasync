## ADDED Requirements

### Requirement: Filtros Mañana/Tarde y visibilidad de modalidad Presencial/Virtual en Agenda Docente
El sistema SHALL ofrecer filtros rápidos de turno (`Todos`, `Mañana`, `Tarde`) en `/admin/horarios` aplicables a Vista Lista y Vista Tabla, SHALL permitir elegir modalidad `Presencial` o `Virtual` al inscribir alumnos manualmente, y SHALL incluir la casilla `Modalidad` dentro de `"Mostrar en celdas"` de la Vista Tabla.

#### Scenario: Docente filtra turno Tarde y activa Modalidad en la tabla semanal
- **WHEN** el Administrador selecciona el filtro `Tarde` y tilda `Modalidad` en `"Mostrar en celdas"` en `/admin/horarios`
- **THEN** la agenda muestra únicamente franjas del turno tarde y las celdas ocupadas indican si la clase es Presencial o Virtual
