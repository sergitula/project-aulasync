## 1. Infraestructura táctil reutilizable
- [x] 1.1 Agregar utilidad `.no-scrollbar` en `src/app/globals.css` y crear `src/components/mobile-action-sheet.tsx`.

## 2. Fase P1 y P2 — Agenda (`/admin/horarios`) y Configuración (`/admin/configuracion`)
- [x] 2.1 Aplicar `MobileActionSheet` en `SlotCard` y `BookingRowItem` (`md:hidden`) y compactar cabecera/badges en móvil preservando escritorio (`hidden md:flex`).
- [x] 2.2 Colapsar filtros de Agenda en botón `Filtros (N)` en móvil y convertir tabs de Agenda y Configuración a carril horizontal táctil en `< md`.

## 3. Fase P3 — Cuenta Corriente (`/admin/cuenta-corriente`)
- [x] 3.1 Renderizar *Saldos por alumno* como tarjetas tocables en `md:hidden` manteniendo la tabla intacta en `hidden md:block`, y mejorar objetivos táctiles en *Libro Mayor*.

## 4. Fase P4 y P5 — Alumnos, Precios y Resumen (`/admin`)
- [x] 4.1 Aplicar `MobileActionSheet` en `StudentRow` y `PricingManager`, y carril horizontal en filtros de Alumnos.
- [x] 4.2 Ajustar espaciado compacto de KPIs y encabezado/filas de `UpcomingSessionsPanel` en móvil.

## 5. Verificación y cierre
- [x] 5.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #28 y subir a `main`.
