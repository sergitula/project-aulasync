# Cambio #31 — Chips toggle modernos globales (reemplazo total de checkboxes nativos) y ancho adaptable en tabla `/horarios`

## Por qué
El nuevo estilo de chips toggle en `Mostrar en celdas` mejoró notablemente la estética y coherencia visual en móvil y escritorio, pero todavía quedaban 13 checkboxes nativos del navegador repartidos en Agenda, Configuración, Cuenta Corriente, Admin Precios y Horarios. Además, la tabla de disponibilidad en `/horarios` seguía forzando `min-w-[640px]` incluso cuando solo hay 1 o 2 días visibles.

## Qué cambia
1. **Componente reutilizable `ToggleChip`** (`src/components/toggle-chip.tsx`): reemplaza checkboxes nativos manteniendo 100% de compatibilidad con `FormData`, `react-hook-form` (`register`), accesibilidad por teclado (`sr-only` + `focus-visible`) y temas oscuro/claro, en dos variantes (`pill` y `card`, con tono `default` o `danger`).
2. **Reemplazo global de los 13 checkboxes restantes** en móvil y escritorio:
   - Agenda (`/admin/horarios`): *Mostrar turnos pasados* (móvil y escritorio), bloques parciales en *Marcar Dictada*, *Excepción manual*, *Confirmación de borrado sin correo* y días de la semana en *Plantilla semanal*.
   - Configuración (`/admin/configuracion`): switches de avisos manuales al alumno y switches de notificaciones al docente.
   - Cuenta Corriente (`/admin/cuenta-corriente`): opción *Notificar por correo sobre esta anulación*.
   - Admin Precios (`/admin/precios`): *Usar como tarifa base sugerida por hora*.
   - Disponibilidad (`/horarios`): *Combinar más de una materia en esta sesión*.
3. **Ancho adaptable en tabla de `/horarios`** (`schedule-grid-client.tsx`): aplica la misma regla dinámica según `tableDates.length` (`<= 2` sin `min-w`, `3` con `min-w-[440px]`, `4+` con `min-w-[640px]`).

## Impacto
- **Base de datos**: Ninguno (0 migraciones).
- **Ramas Git**: `main` y `production`.
