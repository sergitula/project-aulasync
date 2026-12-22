## Why
El docente necesita controlar el estado operativo de AulaSync en tiempo real desde la plataforma sin intervenciones técnicas ni despliegues manuales:
1. Poder pausar las reservas online de alumnos manteniendo la grilla pública en modo solo consulta cuando coordina clases manualmente.
2. Activar un modo de **Período de receso / vacaciones** con fecha estimada de regreso y mensaje claro visible en la landing page (`/`), en `/horarios` y en una cinta informativa para alumnos, pausando automáticamente nuevas reservas mientras se mantiene el acceso a `Mi cuenta` y `Precios`.
3. Activar un **Modo mantenimiento** que redirija a visitantes y alumnos comunes a `/mantenimiento`, permitiendo el acceso completo únicamente a administradores y a una lista dinámica de correos de prueba (con su rol real de alumno) sin pausar el cron de correos.
4. Corregir el fallo intermitente del botón `Cambiar a vista Alumno` / `Volver a vista Docente` en el menú de perfil del navbar.

## What Changes
- **Base de datos (Supabase local + script SQL para producción `supabase/prod-patch-operacion-plataforma.sql`)**:
  - Agregar en `public.app_settings`: `student_booking_enabled` (default `true`), `recess_enabled` (default `false`), `recess_return_date` (`date`), `recess_message` (`text`), `maintenance_enabled` (default `false`) y `maintenance_message` (`text`).
  - Crear tabla `public.site_maintenance_allowlist` (RLS estricto solo para `private.is_admin()`) para almacenar correos autorizados en mantenimiento sin exponerlos nunca a usuarios anónimos ni alumnos.
  - Crear RPC `public.can_access_during_maintenance()` (`SECURITY DEFINER`, `SET search_path = ''`) para evaluar acceso en servidor desde `proxy.ts`.
- **Control de mantenimiento (`src/lib/supabase/proxy.ts` y `src/app/mantenimiento/page.tsx`)**:
  - Cuando `maintenance_enabled = true`, redirigir cualquier ruta que no sea `/mantenimiento`, `/login`, `/auth/callback` ni `/api/*` hacia `/mantenimiento` si `can_access_during_maintenance()` devuelve `false`.
  - Crear página dedicada `/mantenimiento` con logo, mensaje del docente, botón opcional de WhatsApp y acceso discreto a `/login` para docentes y cuentas de prueba.
  - Mantener `/api/cron/send-confirmations` activo normalmente en mantenimiento.
- **Configuración → Global (`src/app/admin/configuracion/`)**:
  - Incorporar una segunda tarjeta **`Disponibilidad y estado del sitio`** con los 3 switches (`Permitir reservas online`, `Período de receso`, `Modo mantenimiento`), campos condicionales (fecha de regreso, mensajes), confirmación modal al activar mantenimiento y gestor dinámico de correos de prueba (agregar por correo o desde el padrón de alumnos y quitar con chip `×`).
- **Experiencia del alumno y del docente**:
  - En `/`: cuando `recess_enabled = true`, aprovechar el espacio libre derecho del hero para mostrar la tarjeta destacada de aviso de receso con fecha de regreso, mensaje y WhatsApp.
  - En `/horarios` y `bookSlotAction`: bloquear nuevas reservas (en UI y servidor) cuando `student_booking_enabled = false` o `recess_enabled = true`, mostrando banner claro con botón de WhatsApp; conservar confirmación y cancelación de turnos ya existentes.
  - En `AppNavbar`: mostrar cinta ámbar de `Modo mantenimiento activo` para admins/testers, cinta discreta de `Período de receso` cuando corresponda, y **corregir definitivamente** `Cambiar a vista Alumno` / `Volver a vista Docente` cerrando el menú con estado de carga y navegando con `window.location.assign()` tras actualizar la cookie HTTP-only.
- Todo se implementa y publica únicamente en la rama `main` (sin tocar `production`).
