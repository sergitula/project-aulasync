# Proposal: Mejoras de UX (scroll, pantallas de carga, vista docente y plantilla semanal)

## Why
- En `/horarios` (vista tabla), seleccionar una segunda franja al final de la página no vuelve a scrollear hacia el formulario de reserva.
- Al navegar entre rutas se ven bloques grises sin contexto en lugar de un indicador de carga claro con ícono y mensaje.
- El rol docente (`admin`) veía enlaces y controles propios de alumnos (`Mis clases`, `Mi cuenta`, auto-reserva en `/horarios`), lo cual resulta incómodo en el uso diario.
- En `/admin/horarios`, `Fecha hasta` permitía elegir una fecha menor a `Fecha desde`, y la plantilla semanal solo dejaba limpiar día por día sin opción de vaciar todo de una vez.

## What Changes
1. **Scroll automático en `/horarios`**: hacer scroll suave al panel de reserva cada vez que cambia `activeSlotId`.
2. **Pantallas de carga intermedias (`PageLoadingState`)**: crear un componente reutilizable con ícono visible y mensaje contextual, aplicándolo en `loading.tsx` y `<Suspense fallback>` de todas las rutas principales (públicas, alumno y docente).
3. **Limpieza de interfaz para rol `admin`**: ocultar `Mis clases` y `Mi cuenta` del navbar para administradores, y mostrar `/horarios` en modo vista previa pública con acceso directo a `/admin/horarios`.
4. **Validación de rango de fechas en `/admin/horarios`**: impedir seleccionar `Fecha hasta < Fecha desde` en UI (`min` + autoajuste) y validar en servidor.
5. **Vaciar plantilla completa en `/admin/horarios`**: agregar botón con `ConfirmModal` y Server Action para borrar todas las franjas de la plantilla semanal.

## Impact
- 0 cambios de base de datos.
- Solo en rama `main` (sin desplegar a `production`).
