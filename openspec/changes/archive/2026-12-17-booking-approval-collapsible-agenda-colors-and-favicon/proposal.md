# Change: Habilitación docente para reservar, paneles desplegables en Agenda, paleta por alumno y favicon AulaSync

## Why
1. **Control anti-spam de reservas (`can_book`)**: Al publicar la app abiertamente, cualquier persona con Google podría registrarse y ocupar turnos sin haberse presentado nunca. El docente necesita una doble verificación de alta (`Pendiente de alta` → `Habilitado para reservar`) antes de que un alumno nuevo pueda reservar turnos online.
2. **Agenda móvil sobrecargada (`/admin/horarios`)**: Los paneles "Agregar franja puntual" y "Acciones por rango" abiertos por defecto obligan a hacer mucho scroll en celular antes de ver la agenda real.
3. **Legibilidad del horario y diferenciación de alumnos**: El pill de horario/duración (`08:00–09:30 · 1 h 30 min`) tiene bajo contraste en Modo Oscuro, y cuando hay varios alumnos conviene distinguirlos con una paleta de colores diferente por alumno.
4. **Identidad de marca (Favicon)**: La pestaña del navegador todavía muestra la "N" por defecto de Next.js en lugar del ícono de AulaSync.

## What Changes
- **Base de datos (Supabase + `supabase/prod-patch-change-15.sql`)**:
  - Agregar columna `can_book boolean NOT NULL DEFAULT false` en `public.profiles` (dejando `true` para los usuarios ya existentes en la migración).
  - Actualizar `private.prevent_profile_role_escalation` para impedir que un alumno modifique su propio `can_book`.
  - Actualizar `book_consecutive_slots_multi` para exigir `can_book = true` al reservar.
  - Actualizar `admin_mark_session_taught` para habilitar automáticamente `can_book = true` al marcar la primera clase dictada del alumno.
- **Habilitación docente en UI**:
  - `/admin/alumnos`: nuevo filtro **`Pendientes de alta`**, badge `Pendiente de alta` / `Habilitado`, botón `Habilitar reservas` / `Pausar reservas`, y alumnos manuales creados con `can_book = true`.
  - `/admin`: alerta rápida cuando hay alumnos pendientes de habilitación.
  - `/horarios`: aviso claro para alumnos autenticados con `can_book = false` indicando que requieren el alta del docente para reservar, ocultando los controles de reserva.
- **Mejoras visuales en `/admin/horarios` y Favicon**:
  - Colapsar por defecto "Agregar franja puntual" y "Acciones por rango" detrás de 2 botones destacados desplegables.
  - Aplicar paleta de colores determinística por alumno (6 colores con alto contraste en Modo Oscuro y Modo Claro) en el pill de horario/duración, borde izquierdo de la fila y celdas de la Vista Tabla.
  - Reemplazar `src/app/favicon.ico` por `src/app/icon.svg` con el logo oficial de AulaSync.

## Impact
- Affected specs: `student-lifecycle`, `slot-booking-and-capacity`, `admin-agenda-ux`, `ui-theme-and-navigation`.
- Affected code: `src/app/icon.svg`, `src/app/admin/page.tsx`, `src/app/admin/alumnos/*`, `src/app/horarios/*`, `src/app/admin/horarios/schedule-admin-client.tsx`, `src/types/database.types.ts`, `supabase/prod-patch-change-15.sql`.
