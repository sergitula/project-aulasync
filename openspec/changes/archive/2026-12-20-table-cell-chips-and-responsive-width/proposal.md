# Cambio #30 — Chips modernos para "Mostrar en celdas" y ancho adaptable de tabla en móvil

## Por qué
En la Vista Tabla de Agenda (`/admin/horarios`) y en `/horarios`, el bloque `Mostrar en celdas` usaba checkboxes nativos del navegador con etiquetas largas (`Modalidad (Presencial / Virtual)`) que se desalineaban en 3 líneas en móvil. Además, la tabla aplicaba siempre `min-w-[640px]` incluso cuando solo había 1 o 2 días visibles, desplazando el texto centrado de la celda hacia el borde derecho de la pantalla en `375px`.

## Qué cambia
1. Reemplazar los checkboxes nativos de `Mostrar en celdas` (Agenda docente) y `Mostrar en mis turnos` (vista alumno) por **chips toggle accesibles** (`aria-pressed` + ícono `LuCheck`) con paleta esmeralda/menta integrada al modo oscuro y claro, organizados en grilla 2×2 en móvil y en línea en escritorio (`sm:flex`).
2. Ajustar dinámicamente el `min-w` de la tabla de Agenda según la cantidad de días visibles (`tableDates.length`) para que con 1 o 2 días encaje limpio en móvil sin recortar el texto.
