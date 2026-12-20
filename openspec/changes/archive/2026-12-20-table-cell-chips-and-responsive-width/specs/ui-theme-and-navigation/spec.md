## ADDED Requirements

### Requirement: Selector de columnas de tabla con chips toggle y ancho adaptable
Los selectores de campos visibles en celdas (`Mostrar en celdas` en `/admin/horarios` y `Mostrar en mis turnos` en `/horarios`) SHALL renderizarse como botones toggle tipo chip (`aria-pressed`) estilizados con el tema oscuro/claro de AulaSync, y la tabla de Agenda SHALL adaptar su ancho mínimo según la cantidad de días visibles para evitar recortes innecesarios en móvil.

#### Scenario: Personalizar columnas visibles en Vista Tabla desde móvil
- **WHEN** el docente o alumno activa la Vista Tabla en móvil (`< 640px`)
- **THEN** los controles de campos visibles se muestran como chips táctiles ordenados sin checkboxes nativos desalineados
- **AND** si hay 1 o 2 días en la tabla, las celdas encajan dentro del ancho del teléfono sin desplazarse fuera de pantalla.
