# Diseño Técnico — Cambio #28 (UX/UI Móvil Panel Docente)

## Estrategia responsive ("Desktop-Safe")
Para garantizar que escritorio (`md:` / `lg:`) permanezca idéntico:
1. Toda barra de botones inline existente pasa a `hidden md:flex` (o `hidden md:inline-flex`), sin modificar su estructura ni clases de escritorio.
2. En paralelo se renderiza su contraparte móvil con `flex md:hidden` (acción principal + `<MobileActionSheet />`).
3. En tablas que desbordan (`Cuenta Corriente — Saldos por alumno`), la tabla existente se envuelve en `hidden md:block` y su versión de tarjetas compactas usa `md:hidden`.

## Componente `MobileActionSheet`
- Archivo: `src/components/mobile-action-sheet.tsx`.
- Props:
  - `title: string` (ej. `"08:30 – 09:00"` o nombre del alumno)
  - `subtitle?: string` (ej. materia / horario)
  - `triggerLabel?: string` (accesibilidad `aria-label`)
  - `items: MobileActionItem[]` donde cada ítem tiene `id`, `label`, `icon?`, `onSelect`, `variant?: "default" | "danger"`, `disabled?: boolean`, `hidden?: boolean`.
- Comportamiento:
  - Trigger: botón cuadrado táctil `h-9 w-9` con ícono `LuEllipsisVertical` (`⋯`).
  - Al abrirse: portal/overlay `fixed inset-0 z-50 flex items-end bg-slate-950/60 backdrop-blur-[1px] md:hidden`, con panel inferior redondeado arriba (`rounded-t-2xl`), *handle* visual sutil, título/subtítulo, botones full-width de `min-h-11` (`44px`), divisor antes de ítems `danger`, y botón `Cancelar`.
  - Cierra con clic fuera, tecla `Escape`, o al seleccionar una acción.
  - Compatible con Light Mode (`#faf8f5`) y Dark Mode (`#11161f`) mediante clases semánticas de `globals.css`.

## Utilidad CSS `no-scrollbar`
- En `src/app/globals.css`, agregar `.no-scrollbar` para carriles horizontales táctiles limpios en móvil (`overflow-x-auto`).
