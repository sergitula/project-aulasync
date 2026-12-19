## 1. Pantallas de carga
- [x] 1.1 Crear `src/components/page-loading-state.tsx` con íconos temáticos y mensajes cortos.
- [x] 1.2 Agregar `loading.tsx` y actualizar `<Suspense fallback>` en las rutas públicas, alumno y admin.

## 2. Scroll en /horarios y limpieza de vista docente
- [x] 2.1 Corregir scroll automático al panel de reserva en `src/app/horarios/schedule-grid-client.tsx`.
- [x] 2.2 Ocultar `Mis clases` y `Mi cuenta` en `src/components/app-navbar-client.tsx` para `role === "admin"` y habilitar modo vista previa en `/horarios`.

## 3. Agenda y plantilla semanal
- [x] 3.1 Validar `Fecha hasta >= Fecha desde` en UI y servidor en `/admin/horarios`.
- [x] 3.2 Agregar acción y botón con `ConfirmModal` para vaciar la plantilla semanal completa.

## 4. Validación y commit local en main
- [x] 4.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #19 y commitear en `main` (sin tocar `production`).
