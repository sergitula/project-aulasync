# Diseño Técnico — Cambio #30

- Botones chip con `type="button"` y `aria-pressed={active}`, usando `LuCheck` cuando está activo y la misma paleta menta/esmeralda (`emerald-500/15` + `#6EE7B7` en dark).
- Etiquetas breves (`Nombre`, `Materia`, `Modalidad`, `Grupo / Tema`) con subtítulo `"Estado siempre visible"` alineado al encabezado.
- En `schedule-admin-client.tsx`, ancho de tabla dinámico: sin `min-w-[640px]` forzado cuando `tableDates.length <= 2` (`w-full`), `min-w-[440px]` para 3 días y `min-w-[640px]` para 4+ días.
