# Diseño técnico — Controles operativos del sitio y fix de cambio de vista

## 1. Modelo de datos y seguridad (RLS)
- `public.app_settings`:
  - `student_booking_enabled boolean NOT NULL DEFAULT true`
  - `recess_enabled boolean NOT NULL DEFAULT false`
  - `recess_return_date date NULL`
  - `recess_message text NULL`
  - `maintenance_enabled boolean NOT NULL DEFAULT false`
  - `maintenance_message text NULL`
- `public.site_maintenance_allowlist`:
  - `email text PRIMARY KEY CHECK (email = lower(btrim(email)) AND email <> '')`
  - `created_at timestamptz NOT NULL DEFAULT now()`
  - RLS habilitado con política explícita `TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin())`.
- `public.can_access_during_maintenance()`:
  - Función `SECURITY DEFINER`, `SET search_path = ''`, que lee `maintenance_enabled` de `app_settings`; si es `false` retorna `true`; si `private.is_admin()` retorna `true`; de lo contrario compara `lower(coalesce(auth.jwt() ->> 'email', ''))` contra `public.site_maintenance_allowlist`.
- Se genera `supabase/prod-patch-operacion-plataforma.sql` idempotente para futura aplicación en producción.

## 2. Proxy de mantenimiento y página `/mantenimiento`
- `src/lib/supabase/proxy.ts` consulta `app_settings.maintenance_enabled` en rutas de página (excluyendo `/mantenimiento`, `/login`, `/auth/callback`, `/api/*`, `/confirmacion/*`). Si está activo y `can_access_during_maintenance()` devuelve `false`, redirige a `/mantenimiento`. Si el mantenimiento está inactivo y el usuario entra a `/mantenimiento`, redirige a `/`.
- `src/app/mantenimiento/page.tsx` muestra estado claro de mantenimiento, mensaje configurado, enlace WhatsApp del docente (si existe) y botón discreto hacia `/login`.

## 3. Fix definitivo del botón de cambio de vista
- `toggleAdminViewModeAction` actualiza/elimina la cookie HTTP-only y retorna `{ destination: "/horarios" | "/admin" }` (sin `redirect()` del lado servidor que puede quedar atrapado en el mismo path).
- `AppNavbarClient` invoca la acción con `useTransition`, cierra el popover y ejecuta `window.location.assign(destination)` para garantizar una transición limpia y determinista.
