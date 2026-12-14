# Design

## Context

El repositorio `project-aulasync` ya cuenta con Next.js 16.5.1 (App Router en `src/app/`), React 19.3.1, Tailwind CSS 4.3.3, `@supabase/ssr` y `@supabase/supabase-js`, y las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` configuradas para el proyecto Supabase `clases-particulares` (ref `eivpfrshtylstydlxrpy`), cuyo esquema `public` se encuentra actualmente vacío. Ver `proposal.md` para la motivación y el alcance del Cambio #1.

## Goals / Non-Goals

**Goals:**
- Establecer el esquema relacional inicial completo de AulaSync en PostgreSQL (Supabase) con integridad referencial, índices y Row Level Security (RLS) desde el inicio.
- Permitir la convivencia transparente entre alumnos autenticados con Google y alumnos cargados manualmente por el docente ("de imprevisto"), con vinculación automática por correo electrónico.
- Garantizar aislamiento estricto de datos por rol (`anon`, `student`, `admin`) sin depender de `user_metadata` ni de funciones deprecadas (`auth.role()`).
- Implementar autenticación con Google OAuth (PKCE) y manejo de sesión compatible con Next.js 16 (`src/proxy.ts` + `@supabase/ssr`).
- Implementar la pantalla obligatoria de Onboarding de datos reales (`/onboarding`) y la vista de edición de perfil (`/perfil`).

**Non-Goals:**
- Interfaz de grilla de horarios, plantillas semanales, reservas o administración de franjas (se abordará en un cambio posterior).
- Envío de correos transaccionales (Resend/Nodemailer) y flujo de confirmación por email.
- Cartelera de precios interactiva, Libro Mayor en UI y exportación a Excel (`.xlsx`).
- Integración de mensajería con WhatsApp (solo se almacena el número en `profiles.whatsapp`).
- Tests automatizados (diferidos por decisión del usuario para la etapa final una vez operativa toda la plataforma).

## Decisions

### 1. Esquema relacional inicial completo en `public`
Se creará el conjunto base de 8 tablas relacionales del dominio en la migración inicial para establecer claves foráneas, enums y tipos TypeScript coherentes desde el comienzo:

- **Enums**:
  - `public.user_role`: `'student'`, `'admin'`
  - `public.shift_period`: `'morning'`, `'afternoon'`
  - `public.capacity_mode`: `'strict'`, `'mixed'`
  - `public.booking_status`: `'booked'`, `'confirmed'`, `'cancelled_by_student'`, `'cancelled_by_admin'`, `'taught'`, `'not_taught'`
  - `public.pricing_type`: `'single_class'`, `'pack'`, `'promotion'`
  - `public.ledger_entry_type`: `'charge'`, `'payment'`
- **Tablas**:
  - `public.profiles`: `id` (`uuid PK DEFAULT gen_random_uuid()`), `auth_user_id` (`uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL`), `email` (`text` con índice único parcial case-insensitive `UNIQUE (lower(email)) WHERE email IS NOT NULL`), `first_name` (`text`), `last_name` (`text`), `whatsapp` (`text`), `role` (`user_role NOT NULL DEFAULT 'student'`), `profile_completed` (`boolean NOT NULL DEFAULT false`), `created_at`, `updated_at`.
  - `public.subjects`: `id` (`uuid PK DEFAULT gen_random_uuid()`), `name` (`text NOT NULL UNIQUE`), `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`, `updated_at`.
  - `public.app_settings`: tabla singleton (`id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1)`), `default_capacity_mode` (`capacity_mode NOT NULL DEFAULT 'strict'`), `default_mixed_capacity` (`integer NOT NULL DEFAULT 2 CHECK (default_mixed_capacity >= 1)`), `confirmation_lead_minutes` (`integer NOT NULL DEFAULT 120 CHECK (confirmation_lead_minutes >= 15)`), `timezone` (`text NOT NULL DEFAULT 'America/Argentina/Buenos_Aires'`), `currency` (`text NOT NULL DEFAULT 'ARS'`), `updated_at`.
  - `public.schedule_templates`: plantilla semanal recurrente con `id` (`uuid PK DEFAULT gen_random_uuid()`), `day_of_week` (`smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6)`), `start_time` (`time NOT NULL`), `end_time` (`time NOT NULL`), `shift` (`shift_period NOT NULL`), `capacity_mode` (`capacity_mode` nullable para heredar global), `max_mixed_capacity` (`integer` nullable), `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`, `updated_at`, con `CHECK (end_time > start_time)`.
  - `public.schedule_slots`: `id` (`uuid PK DEFAULT gen_random_uuid()`), `template_id` (`uuid REFERENCES schedule_templates(id) ON DELETE SET NULL`), `slot_date` (`date NOT NULL`), `start_time` (`time NOT NULL`), `end_time` (`time NOT NULL`), `shift` (`shift_period NOT NULL`), `capacity_mode` (`capacity_mode` nullable para heredar global), `max_mixed_capacity` (`integer` nullable), `is_blocked` (`boolean NOT NULL DEFAULT false`), `blocked_reason` (`text`), `created_at`, `updated_at`, con `CHECK (end_time > start_time)`.
  - `public.bookings`: `id` (`uuid PK DEFAULT gen_random_uuid()`), `slot_id` (`uuid NOT NULL` → `schedule_slots.id`), `student_id` (`uuid NOT NULL` → `profiles.id`), `subject_id` (`uuid NOT NULL` → `subjects.id`), `group_code` (`text`), `topic` (`text`), `is_admin_exception` (`boolean NOT NULL DEFAULT false`), `status` (`booking_status NOT NULL DEFAULT 'booked'`), `confirmation_token` (`uuid NOT NULL UNIQUE DEFAULT gen_random_uuid()`), `confirmation_sent_at`, `confirmed_at`, `cancelled_at`, `created_at`, `updated_at`. Incluye índice único parcial `bookings_unique_active_slot_student` sobre `(slot_id, student_id) WHERE status IN ('booked', 'confirmed')` para impedir reservas activas duplicadas del mismo alumno en una misma franja.
  - `public.pricing_items`: `id` (`uuid PK DEFAULT gen_random_uuid()`), `title` (`text NOT NULL`), `description` (`text`), `item_type` (`pricing_type NOT NULL`), `price_amount` (`numeric(12,2) NOT NULL CHECK (price_amount >= 0)`), `conditions` (`text`), `is_default_base_rate` (`boolean NOT NULL DEFAULT false`, con índice único parcial `WHERE is_default_base_rate = true`), `is_active` (`boolean NOT NULL DEFAULT true`), `sort_order` (`integer NOT NULL DEFAULT 0`), `created_at`, `updated_at`. Permite sugerir automáticamente la tarifa base al marcar una clase como `"Dictada"`, manteniéndola libremente editable por el docente al guardar el cargo en `ledger_entries`.
  - `public.ledger_entries`: `id` (`uuid PK DEFAULT gen_random_uuid()`), `student_id` (`uuid NOT NULL` → `profiles.id`), `booking_id` (`uuid` nullable → `bookings.id`), `entry_type` (`ledger_entry_type NOT NULL`), `amount` (`numeric(12,2) NOT NULL CHECK (amount > 0)`), `occurred_at` (`timestamptz NOT NULL DEFAULT now()`), `note` (`text`), `created_by` (`uuid` → `profiles.id`), `created_at`.

*Alternativa considerada*: Vincular `profiles.id` directamente como PK hacia `auth.users.id`. Se reemplazó por `profiles.id` independiente + `auth_user_id` nullable/unique para que el docente pueda cargar alumnos manualmente ("de imprevisto") sin exigir login previo con Google y vincularlos automáticamente por correo cuando ingresen.

### 2. Autorización RLS mediante `private` y protección contra escalado de rol
- Todas las tablas de `public` tendrán `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
- Se creará un esquema no expuesto `private` con las funciones:
  - `private.is_admin()`: `SECURITY DEFINER`, `SET search_path = ''`, `STABLE`, que verifica si existe una fila en `public.profiles` con `auth_user_id = (select auth.uid())` y `role = 'admin'`.
  - `private.current_profile_id()`: `SECURITY DEFINER`, `SET search_path = ''`, `STABLE`, que devuelve `public.profiles.id` correspondiente a `auth_user_id = (select auth.uid())`, simplificando y acelerando las políticas RLS sobre `bookings` y `ledger_entries`.
  - `private.handle_new_user()`: trigger `AFTER INSERT ON auth.users` que intenta vincular primero un registro manual existente en `public.profiles` (`lower(email) = lower(NEW.email) AND auth_user_id IS NULL`) asignando `auth_user_id = NEW.id`; si no existe, inserta un nuevo perfil con `role = 'student'` y `profile_completed = false`.
  - `private.prevent_profile_role_escalation()`: trigger `BEFORE UPDATE ON public.profiles` que bloquea cambios en `role`, `email` o `auth_user_id` cuando el usuario autenticado no es `admin`.
  - `private.set_updated_at()`: trigger estándar para mantener `updated_at = now()`.
- Políticas RLS:
  - `profiles`: `student` solo puede `SELECT` y `UPDATE` su propia fila (`auth_user_id = (select auth.uid())`); `admin` tiene acceso completo (`SELECT`, `INSERT`, `UPDATE`, `DELETE`). `anon` sin acceso.
  - `subjects` y `pricing_items`: `SELECT` público (`TO anon, authenticated`) para registros activos; gestión completa solo `admin`.
  - `schedule_templates`: acceso completo solo `admin`.
  - `schedule_slots`: `SELECT` público (`TO anon, authenticated`) para mostrar disponibilidad sin datos personales; gestión completa solo `admin`.
  - `bookings` y `ledger_entries`: `student` solo puede leer sus propios registros (`student_id = (select private.current_profile_id())`); `admin` tiene acceso completo; `anon` sin acceso.
  - `app_settings`: `SELECT` para `anon` y `authenticated`; `UPDATE` solo `admin`.

### 3. Integración Next.js 16 (`src/proxy.ts`) y `@supabase/ssr`
- En Next.js 16, `middleware.ts` está deprecado y fue reemplazado por `src/proxy.ts` (exportando `export async function proxy(request: NextRequest)`).
- Se crearán utilidades en `src/lib/supabase/`:
  - `client.ts`: `createBrowserClient<Database>` usando `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  - `server.ts`: `createServerClient<Database>` integrado con `cookies()` de `next/headers`.
  - `proxy.ts`: `updateSession(request)` para refrescar cookies de sesión, validar el usuario con `supabase.auth.getUser()` y aplicar redirecciones según estado de sesión, `profile_completed` y `role` (consultando `profiles` por `auth_user_id = user.id`).
- Route Handler `src/app/auth/callback/route.ts`: intercambia `code` mediante `supabase.auth.exchangeCodeForSession(code)`, consulta `public.profiles` por `auth_user_id = user.id` y redirige a `/onboarding` si `profile_completed = false`, o a `/admin` / `/perfil` según rol.

### 4. Onboarding y Perfil con Server Actions
- `/login`: pantalla limpia y responsiva con botón "Continuar con Google" (`supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })`) y manejo de mensajes de error.
- `/onboarding`: formulario con Server Action que valida en servidor:
  - `first_name` y `last_name`: obligatorios, `trim()`, longitud entre 2 y 80 caracteres.
  - `whatsapp`: obligatorio, sanitizado (admite `+`, espacios y guiones; entre 8 y 15 dígitos numéricos reales).
  - Muestra el correo electrónico de Google en modo solo lectura indicando que las notificaciones se envían por correo electrónico.
  - Actualiza `public.profiles` (filtrando por `auth_user_id = user.id`) con `profile_completed = true` y redirige al destino correspondiente.
- `/perfil`: permite al alumno autenticado revisar su correo y editar `first_name`, `last_name` y `whatsapp`, además de cerrar sesión.
- `/` (Home temporal de bienvenida/estado): muestra estado de sesión (Invitado vs Alumno vs Admin) y accesos rápidos a `/login`, `/perfil` o `/admin` (placeholder de verificación de rol para este cambio).

## Risks / Trade-offs

- **Configuración de Google OAuth en Supabase Dashboard** → Requiere que el usuario configure Client ID/Secret de Google Cloud y agregue `http://localhost:3000/auth/callback` en Redirect URLs de Supabase Auth. Se incluirá como paso explícito de verificación en `tasks.md`.
- **Lectura de perfil en `src/proxy.ts`** → Se consulta `profiles (role, profile_completed)` solo cuando existe un usuario autenticado y excluyendo recursos estáticos en el `matcher` para minimizar latencia.
- **Asignación del primer Administrador (docente)** → Ningún usuario puede auto-asignarse `admin` desde la app por seguridad. El docente inicia sesión una vez con su cuenta de Google y luego se promueve su registro a `role = 'admin'` vía SQL en Supabase MCP o Dashboard.

## Migration Plan

1. Ejecutar la migración SQL inicial sobre Supabase (`eivpfrshtylstydlxrpy`) vía Supabase MCP (`apply_migration`).
2. Ejecutar `get_advisors` (`security` y `performance`) vía Supabase MCP y resolver cualquier advertencia crítica.
3. Generar `src/types/database.types.ts` usando `generate_typescript_types` vía Supabase MCP.
4. Implementar los clientes Supabase, `src/proxy.ts`, `/auth/callback`, `/login`, `/onboarding`, `/perfil` y validar compilación (`npm run build` / `npm run lint`).
5. Tras el primer login del docente con Google, ejecutar actualización controlada `UPDATE public.profiles SET role = 'admin' WHERE lower(email) = lower('<correo-docente>');`.
6. **Rollback**: Al ser el Cambio #1 sobre un esquema `public` vacío, un rollback completo consiste en eliminar el esquema `private` y las tablas/enums creados en `public`.
