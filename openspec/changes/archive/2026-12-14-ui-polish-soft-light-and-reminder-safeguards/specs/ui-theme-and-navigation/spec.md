## ADDED Requirements

### Requirement: Modo Claro de paleta cálida suave y alto contraste en reservas propias
El sistema SHALL renderizar el Modo Claro con una paleta cálida y suave (sin blanco puro encandilante) manteniendo contraste legible, y SHALL destacar visualmente los turnos ya reservados por el alumno ("Tu turno ×") en `/horarios` con un estilo sólido claramente diferenciable de los turnos libres.

#### Scenario: Alumno visualiza sus turnos reservados y alterna a Modo Claro
- **WHEN** un alumno con reservas activas abre `/horarios` en Modo Oscuro o Modo Claro
- **THEN** sus turnos reservados resaltan con relleno sólido de alto contraste frente a los horarios libres y el Modo Claro utiliza tonos cálidos suaves
