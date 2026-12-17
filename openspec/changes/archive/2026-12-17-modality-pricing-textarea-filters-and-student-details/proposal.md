# Change: Modalidad Presencial/Virtual, textareas en precios, filtros en Agenda, datos propios y aviso de confirmación en /horarios

## Why
1. **Modalidad de clase (Presencial / Virtual)**: Los alumnos y el docente necesitan especificar si cada clase reservada será Presencial o Virtual, y visualizar ese dato en la agenda, en "Mis clases" y en los recordatorios por correo.
2. **Edición cómoda de precios (`/admin/precios`)**: Los campos de una sola línea para Descripción y Condiciones ocultan textos largos al redactar promociones o packs.
3. **Filtros y visibilidad en `/admin/horarios`**: Faltan filtros rápidos de turno (`Todos`, `Mañana`, `Tarde`) en la Agenda docente y la opción de mostrar la modalidad (`Presencial` / `Virtual`) dentro de las celdas de la Vista Tabla.
4. **Información propia y aviso claro en `/horarios`**: Los alumnos quieren ver sus propios datos registrados (materia, modalidad, tema/grupo) en "Tu turno ×" con checkboxes configurables (sin exponer jamás datos de otros alumnos), y recibir un aviso visible indicando que es obligatorio confirmar las reservas (por correo electrónico o WhatsApp).

## What Changes
- **Base de datos (Supabase + patch SQL incremental para producción)**:
  - Agregar columna `modality text NOT NULL DEFAULT 'presencial' CHECK (modality IN ('presencial', 'virtual'))` en `public.bookings`.
  - Actualizar `book_consecutive_slots_multi` y `admin_add_consecutive_bookings` para aceptar `p_modality text DEFAULT 'presencial'`.
  - Generar archivo incremental `supabase/prod-patch-change-13.sql` para aplicar en la BD de producción sin afectar datos existentes.
- **Precios (`/admin/precios` y `/precios`)**:
  - Reemplazar inputs de Descripción y Condiciones por `<textarea rows={3}>` redimensionables (`resize-y`) y renderizar saltos de línea (`whitespace-pre-line`).
- **Horarios y Mis Clases (`/horarios` y `/mis-clases`)**:
  - Banner destacado informando que es obligatorio confirmar las reservas (aviso por correo electrónico o confirmación por WhatsApp).
  - Selector **Presencial / Virtual** al reservar en `/horarios`.
  - Checkboxes **"Mostrar en mis turnos"** (`Materia`, `Modalidad`, `Tema / Grupo`) persistidos en `localStorage`, mostrando únicamente datos de las propias reservas del alumno autenticado.
  - Badge de modalidad en `/mis-clases` y en correos de recordatorio.
- **Agenda docente (`/admin/horarios`)**:
  - Filtros rápidos `Todos` / `Mañana` / `Tarde` en Vista Lista y Vista Tabla.
  - Selector **Presencial / Virtual** en `+ Inscribir alumno`.
  - Checkbox `Modalidad` en `"Mostrar en celdas"` (Vista Tabla) y badge de modalidad en cada reserva.

## Impact
- Affected specs: `slot-booking-and-capacity`, `pricing-catalog`, `admin-agenda-ux`.
- Affected code: `src/app/horarios/*`, `src/app/mis-clases/page.tsx`, `src/app/admin/precios/pricing-manager.tsx`, `src/app/precios/page.tsx`, `src/app/admin/horarios/*`, `src/lib/email/*`, `src/types/database.types.ts`, `supabase/prod-patch-change-13.sql`.
