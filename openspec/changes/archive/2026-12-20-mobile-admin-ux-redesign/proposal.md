# Cambio #28 — Rediseño UX/UI móvil del Panel Docente (sin alterar escritorio)

## Por qué
En pantallas móviles (`< 768px`, especialmente `360px–430px`), las vistas del panel docente acumulan demasiados botones, badges y filtros visibles al mismo tiempo:
- En **Agenda**, cada tarjeta de turno reúne 4 botones en el encabezado y 4 botones pequeños en cada alumno (8 botones compitiendo en una sola tarjeta), además de una barra superior de filtros que consume casi toda la primera pantalla.
- En **Cuenta Corriente**, la tabla de saldos por alumno exige scroll horizontal para ver el saldo actual.
- En **Padrón de Alumnos**, **Admin Precios** y **Configuración**, los botones por tarjeta y las pestañas/filtros envuelven en múltiples filas con objetivos táctiles pequeños.

En escritorio (`md:` / `lg:`), la distribución actual funciona muy bien y **no debe alterarse**.

## Qué cambia
1. **Componente reutilizable `MobileActionSheet`** (`src/components/mobile-action-sheet.tsx`): botón táctil `⋯` (`h-9 w-9`) visible solo en `< md` (`md:hidden`) que despliega un *bottom sheet* limpio con soporte dark/light, cierre por backdrop/Escape y separación visual de acciones destructivas en rojo.
2. **Agenda (`/admin/horarios`) solo móvil (`< md`)**:
   - `SlotCard`: acción principal `+ Inscribir` (o `Desbloquear`) visible y `Cupo`, `Bloquear` y `Eliminar turno` dentro de `MobileActionSheet`.
   - `BookingRowItem`: acción principal `Dictada` visible con altura táctil cómoda y `Recordatorio`, `No dictada` y `Quitar del turno` dentro de `MobileActionSheet`; cabecera compacta en 2 líneas limpias.
   - Barra superior de filtros colapsable (`Filtros (N)`) junto al toggle `Lista / Tabla`, y carril horizontal deslizable para pestañas en móvil.
3. **Configuración (`/admin/configuracion`) solo móvil (`< md`)**: carril horizontal deslizable (`overflow-x-auto`) para las 4 pestañas con etiquetas cortas/limpias.
4. **Cuenta Corriente (`/admin/cuenta-corriente`) solo móvil (`< md`)**: tarjetas tocables por alumno (`md:hidden`) para *Saldos por alumno* (manteniendo la tabla intacta en `hidden md:block`) y mejora del objetivo táctil en `Anular`.
5. **Padrón de Alumnos (`/admin/alumnos`) y Admin Precios (`/admin/precios`) solo móvil (`< md`)**: `MobileActionSheet` en cada fila (dejando visible la acción principal) y carril horizontal para los filtros de estado en Alumnos.
6. **Resumen Docente (`/admin`) solo móvil (`< md`)**: encabezado y filas de *Próximas clases* optimizados para pantallas de `360px–430px` y espaciado compacto de tarjetas KPI en móvil.

## Impacto
- **Base de datos**: Ninguno (0 migraciones).
- **Escritorio (`md:` / `lg:`)**: 100% preservado sin cambios visuales ni funcionales.
- **Rama Git**: Solo `main` (sin tocar `production`).
