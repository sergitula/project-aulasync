## 1. Fase 4 — Correcciones y pulido integral
- [x] 1.1 Corregir `globals.css` (`bg-slate-50/60` y estados `:hover` oscuros) y las tablas semanales de `/horarios` y `/admin/horarios` (`border-separate`, columna `Horario` legible y separador `Turno tarde` condicionado a `Todos`).
- [x] 1.2 Corregir bug de eliminación + re-registro (`admin/alumnos/actions.ts` + `onboarding/actions.ts`) y renombrar `Dar de baja` → `Archivar` en `students-manager.tsx`.
- [x] 1.3 Aplicar mejoras de `Agenda` (cápsula de tabs + divisor, botones centrados, Paso 1 de `Acciones por rango` con encabezado externo y divisor vertical, `Eliminar` en rojo desde reposo).
- [x] 1.4 Aplicar mejoras de `Precios` (botones centrados + grilla 2 columnas), `Materias` (botón centrado `+ Agregar materia` colapsable) y `Reportes Excel` (Opción B: tarjetas seleccionables + 1 botón centrado).
- [x] 1.5 Reutilizar cápsula segmentada en `/horarios`, `Alumnos` y `Reportes`, y pulir `Configuración` (ocultar antelación en Manual, botón único `Guardar cambios` en Alumnos, 2 columnas en Envío manual, layout 2 columnas en Docente + prueba en tarjeta separada, 2/3 cols dinámicas en Global).
- [x] 1.6 Verificar `openspec validate --strict`, `tsc`, `lint`, `npm test`, `npm run build` y `npx playwright test`, archivar Cambio #38 y publicar únicamente en `main`.
