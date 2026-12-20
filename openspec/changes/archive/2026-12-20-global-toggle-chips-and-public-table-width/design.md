# Diseño Técnico — Cambio #31

## Componente `ToggleChip` (`src/components/toggle-chip.tsx`)
Usa un `<input type="checkbox" className="peer sr-only" ... />` dentro de un `<label>` estilizado con selectores Tailwind v4 `has-[:checked]:...` y `has-[:focus-visible]:ring-2`, acompañado de un indicador visual con `LuCheck` (`opacity-0 peer-checked:opacity-100`).
- Soporta `variant="pill"` (filtros, días de la semana, bloques horarios) y `variant="card"` (opciones con título/descripción en formularios y modales).
- Soporta `tone="default"` (esmeralda/menta) y `tone="danger"` (rojo para confirmaciones destructivas).
- Acepta todas las props nativas de `<input type="checkbox">` (incluyendo `ref` de React 19 para `react-hook-form`, `checked`, `defaultChecked`, `onChange`, `name`, `value`, `required`).
