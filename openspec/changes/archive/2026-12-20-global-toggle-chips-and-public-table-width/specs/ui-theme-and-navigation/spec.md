## ADDED Requirements

### Requirement: Controles toggle modernos en lugar de checkboxes nativos en toda la aplicación
Todos los controles booleanos de selección en AulaSync (móvil y escritorio) SHALL renderizarse mediante el componente `ToggleChip` estilizado con la paleta esmeralda/menta del tema oscuro y claro, sin checkboxes nativos visibles del navegador, preservando accesibilidad por teclado y compatibilidad con `FormData` y `react-hook-form`.

#### Scenario: Interacción con chips toggle en formularios, filtros y modales
- **WHEN** el docente o alumno activa o desactiva opciones booleanas en Agenda, Plantilla semanal, Configuración, Cuenta Corriente, Precios o Disponibilidad de horarios
- **THEN** el control muestra el estilo de chip/tarjeta toggle con ícono de confirmación (`LuCheck`) coherente en modo oscuro y modo claro, tanto en móvil como en escritorio.

### Requirement: Ancho mínimo adaptable en tabla de disponibilidad `/horarios`
La tabla de disponibilidad pública/alumno en `/horarios` SHALL adaptar su ancho mínimo según la cantidad de días mostrados (`tableDates.length`) para evitar recortes laterales en móvil cuando se visualizan 1 o 2 días.

#### Scenario: Tabla de `/horarios` con 1 o 2 días en pantalla móvil
- **WHEN** un visitante o alumno abre la Vista Tabla en `/horarios` desde móvil y hay 1 o 2 días disponibles
- **THEN** la tabla ocupa exactamente el ancho disponible sin forzar `min-w-[640px]` ni recortar el contenido de las celdas.
