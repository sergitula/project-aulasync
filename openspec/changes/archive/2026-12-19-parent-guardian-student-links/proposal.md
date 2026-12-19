# Proposal: Vínculo de Padres/Tutores con cuentas de Alumnos

## Why
- Muchos padres/madres/tutores se registran normalmente con su cuenta de Google, pero necesitan gestionar los turnos, ver las clases reservadas y consultar la cuenta corriente (saldos y pagos) de su hijo/a (o incluso de más de un hijo/a).

## What Changes
1. **Base de datos (100% aditiva)** + `supabase/prod-patch-change-22.sql`:
   - Tabla `public.parent_student_links (id, parent_id, student_id, relationship_label, created_at)` con RLS estricto y helper `public.is_parent_of(uuid)`.
   - Políticas RLS adicionales en `profiles`, `bookings` y `ledger_entries` para que el padre vinculado lea únicamente los datos de sus hijos vinculados.
   - Actualización compatible de `book_consecutive_slots_multi` (parámetro opcional `p_target_student_id uuid DEFAULT NULL`) y `cancel_own_booking_session` para permitir que un padre vinculado reserve y cancele turnos a nombre de su hijo/a.
2. **Gestión docente en `/admin/alumnos`**:
   - Badge visual `"Padre / Tutor de <Alumno>"` en el padrón.
   - Acción para vincular/desvincular a un usuario registrado como padre/tutor de uno o más alumnos.
3. **Flujo del Padre/Tutor en `/horarios`, `/mis-clases` y `/mi-cuenta`**:
   - Si el usuario tiene 1 hijo vinculado, opera automáticamente sobre la cuenta de ese hijo (indicándolo en un banner claro *"Gestionando la cuenta de <Hijo>"*).
   - Si tiene 2 o más hijos vinculados, muestra un selector limpio para elegir qué hijo gestionar en cada pantalla.

## Impact
- 100% aditivo en BD local (`eivpfrshtylstydlxrpy`) + parche `supabase/prod-patch-change-22.sql` guardado para el receso.
- Solo en rama `main` (sin tocar `production`).
