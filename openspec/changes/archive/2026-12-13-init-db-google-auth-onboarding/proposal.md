# Proposal

## Why

La plataforma AulaSync necesita establecer su base de datos relacional segura en Supabase y el flujo de identidad de usuarios antes de habilitar reservas de turnos, notificaciones por correo y cuenta corriente. Sin un esquema inicial con Row Level Security (RLS), autenticación con Google y captura de datos reales (nombre, apellido y WhatsApp), no es posible distinguir roles (Invitado, Alumno, Administrador) ni identificar correctamente a cada alumno al momento de reservar o registrar pagos.

## What Changes

- **Base de datos relacional inicial en Supabase (vía Supabase MCP)**: Creación del esquema base en `public` con tablas relacionales para perfiles y roles (`profiles`, admitiendo tanto usuarios de Google como alumnos cargados manualmente por el docente con vinculación automática por correo), materias (`subjects`), configuración global del docente (`app_settings` con zona horaria y moneda), plantilla semanal recurrente (`schedule_templates`), franjas horarias por fecha (`schedule_slots`), inscripciones (`bookings` con protección anti-duplicados y token único de confirmación), cartelera de precios y promociones (`pricing_items` con marca de tarifa base sugerida) y movimientos de cuenta corriente (`ledger_entries`), todas con RLS habilitado e índices iniciales.
- **Sincronización y vinculación automática de perfil**: Trigger sobre `auth.users` que vincula un perfil manual existente por correo electrónico o crea automáticamente el registro en `public.profiles` con rol por defecto `student`.
- **Autenticación con Google (Supabase Auth + Next.js 16)**: Integración de `@supabase/ssr` (clientes de navegador, servidor y `src/proxy.ts`), pantalla de inicio de sesión con Google, Route Handler `/auth/callback` (PKCE) y cierre de sesión.
- **Onboarding de datos reales**: Pantalla obligatoria al primer inicio de sesión cuando el perfil no está verificado (`profile_completed = false`) para registrar Nombre real, Apellido y número de WhatsApp (reservado para futura extensión de WhatsApp, manteniéndose el correo electrónico como único canal activo de notificaciones).
- **Edición posterior de datos personales**: Vista de perfil del alumno para actualizar sus datos reales y base de permisos RLS para que el Administrador (docente) también pueda editar los datos de cualquier alumno.

## Capabilities

### New Capabilities
- `database-schema`: Esquema relacional inicial de AulaSync en PostgreSQL (Supabase), trigger de provisión de perfiles, índices y políticas de Row Level Security (RLS) para los roles Invitado (`anon`), Alumno (`student`) y Administrador (`admin`).
- `google-auth`: Inicio de sesión con Google mediante Supabase Auth, intercambio PKCE en `/auth/callback`, refresco y protección de sesiones en Next.js 16 (`src/proxy.ts`) y cierre de sesión.
- `student-onboarding`: Registro obligatorio de datos reales (Nombre real, Apellido y WhatsApp) en el primer acceso tras autenticarse con Google, validación de estado de perfil verificado y edición posterior de datos personales.

### Modified Capabilities
<!-- Sin capacidades existentes modificadas: es el Cambio #1 del proyecto. -->

## Impact

- **Base de datos (Supabase `clases-particulares`, ref `eivpfrshtylstydlxrpy`)**: Creación de tablas, enums, trigger `on_auth_user_created`, funciones auxiliares RLS e índices en el esquema `public`. Generación de tipos TypeScript desde el esquema real.
- **Código Next.js (`src/`)**: Nuevos módulos en `src/lib/supabase/` (`client.ts`, `server.ts`, `proxy.ts`), `src/proxy.ts`, Route Handler `src/app/auth/callback/route.ts`, páginas `/login`, `/onboarding`, `/perfil` y Server Actions de autenticación/perfil.
- **Configuración externa requerida por el usuario**: Habilitar el proveedor Google OAuth en Supabase Dashboard y configurar las Redirect URLs (`http://localhost:3000/auth/callback` y URL de producción).
- **Fuera de alcance en este cambio**: Interfaz de grilla de turnos/inscripciones, envío de correos electrónicos, gestión de precios/cuenta corriente, exportación a Excel e integración con WhatsApp.
