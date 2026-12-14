# Tasks

## 1. Base de datos inicial en Supabase (vía Supabase MCP)

- [x] 1.1 Aplicar la migración inicial (`init_schema_and_rls`) en el proyecto Supabase `clases-particulares` (`eivpfrshtylstydlxrpy`) creando el esquema `private`, enums, las 8 tablas base (`profiles` con `auth_user_id` nullable/unique, `subjects`, `app_settings` con `timezone` y `currency`, `schedule_templates`, `schedule_slots`, `bookings` con índice único anti-duplicados y `confirmation_token` único, `pricing_items` con `is_default_base_rate`, y `ledger_entries`), registro singleton inicial en `app_settings`, índices de claves foráneas y triggers (`handle_new_user` con vinculación por email, `prevent_profile_role_escalation`, `set_updated_at`). Verificar mediante `list_tables` que las 8 tablas existan en `public` con sus relaciones.
- [x] 1.2 Habilitar Row Level Security (`ENABLE ROW LEVEL SECURITY`) y aplicar todas las políticas RLS para `anon`, `student` y `admin` (usando `private.is_admin()`, `private.current_profile_id()` y `(select auth.uid())`), y verificar con `get_advisors` (`security` y `performance`) que no existan alertas críticas ni advertencias de RLS faltante.
- [x] 1.3 Generar los tipos TypeScript de Supabase mediante `generate_typescript_types` y guardarlos en `src/types/database.types.ts`. Verificar que el archivo compile sin errores con `npx tsc --noEmit`.

## 2. Integración de Supabase SSR y Proxy de Next.js 16

- [x] 2.1 Crear los clientes tipados de Supabase en `src/lib/supabase/client.ts` (browser), `src/lib/supabase/server.ts` (Server Components / Actions / Route Handlers) y `src/lib/supabase/proxy.ts` (`updateSession`), usando `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Verificar con `npx tsc --noEmit`.
- [x] 2.2 Implementar `src/proxy.ts` (convención de Next.js 16) invocando `updateSession`, protegiendo rutas privadas (`/onboarding`, `/perfil`, `/mis-clases`, `/admin`), forzando redirección a `/onboarding` si `profile_completed = false`, redirigiendo fuera de `/onboarding` si `profile_completed = true` y restringiendo `/admin` al rol `admin`. Verificar el `matcher` excluyendo `_next/static`, `_next/image` y archivos estáticos.
- [x] 2.3 Implementar el Route Handler `src/app/auth/callback/route.ts` para intercambiar el parámetro `code` (PKCE) por sesión en cookies y redirigir a `/onboarding` o al destino por rol, manejando errores hacia `/login?error=...`. Verificar con `npx tsc --noEmit`.

## 3. Inicio de sesión con Google, Onboarding y Perfil

- [x] 3.1 Implementar la pantalla `/login` (`src/app/login/page.tsx`) con botón "Continuar con Google", manejo de errores OAuth y redirección si ya hay sesión activa, además de la Server Action de cierre de sesión (`src/app/auth/actions.ts`). Verificar con `npm run lint`.
- [x] 3.2 Implementar las utilidades de validación de datos reales (`src/lib/validations/profile.ts`: nombre real, apellido y formato de WhatsApp). Verificar compilación con `npx tsc --noEmit` (tests automatizados diferidos a la etapa final del proyecto).
- [x] 3.3 Implementar la pantalla `/onboarding` (`src/app/onboarding/page.tsx`) y su Server Action (`src/app/onboarding/actions.ts`) mostrando el correo de Google en solo lectura (aclarando que las notificaciones son por correo electrónico), guardando `first_name`, `last_name`, `whatsapp` y `profile_completed = true`, y redirigiendo al panel principal. Verificar con `npm run lint`.
- [x] 3.4 Implementar la vista `/perfil` (`src/app/perfil/page.tsx`) y su Server Action (`src/app/perfil/actions.ts`) para que el alumno edite posteriormente sus datos personales y pueda cerrar sesión, y actualizar la página inicial `/` (`src/app/page.tsx`) y placeholder `/admin` (`src/app/admin/page.tsx`) para reflejar el estado de rol (Invitado, Alumno, Administrador). Verificar con `npm run build` y `npm run lint`.

## 4. Puesta en marcha con el usuario

- [x] 4.1 Confirmar junto al usuario la habilitación de Google OAuth en Supabase Dashboard (Client ID/Secret y Redirect URL `http://localhost:3000/auth/callback`) y probar el flujo real de ingreso: `/login` → Google → `/auth/callback` → `/onboarding` → `/perfil` → cerrar sesión.
- [x] 4.2 Promover la cuenta del docente a `role = 'admin'` en `public.profiles` mediante SQL controlado y verificar acceso a `/admin`.

## Workflow follow-up

- Una vez aprobada e implementada la totalidad de las tareas, archivar el cambio `init-db-google-auth-onboarding` con OpenSpec para sincronizar las capacidades a `openspec/specs/`.
- Dejar los tests automatizados para la etapa final del proyecto una vez que todas las funcionalidades estén operando correctamente.
