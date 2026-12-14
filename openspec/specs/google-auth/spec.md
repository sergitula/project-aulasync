# google-auth Specification

## Purpose

Definir el flujo de autenticación con Google mediante Supabase Auth (`@supabase/ssr`), el manejo de sesión en Next.js 16 (`src/proxy.ts`), el cierre de sesión y el control de acceso por rol (Invitado, Alumno y Administrador).

## Requirements

### Requirement: Inicio de sesión con Google vía Supabase Auth (PKCE)
El sistema SHALL ofrecer una pantalla `/login` con inicio de sesión mediante Google OAuth usando Supabase Auth, redirigiendo al Route Handler `/auth/callback` para intercambiar el código de autorización por una sesión válida basada en cookies HTTP.

#### Scenario: Inicio de sesión exitoso con Google
- **WHEN** el usuario selecciona "Continuar con Google" en `/login` y completa la autenticación en Google
- **THEN** Google redirige a `/auth/callback?code=...`, el servidor intercambia el código por una sesión válida en cookies y redirige al usuario a `/onboarding` si su perfil no está completado o al destino correspondiente a su rol si ya está completado

#### Scenario: Error o cancelación en OAuth de Google
- **WHEN** el usuario cancela el consentimiento de Google o `/auth/callback` recibe un error o código inválido
- **THEN** el sistema redirige a `/login` mostrando un mensaje claro de error sin crear sesión parcial

### Requirement: Refresco de sesión y protección de rutas en Next.js 16
El sistema SHALL refrescar automáticamente los tokens de sesión de Supabase en cada solicitud relevante mediante `src/proxy.ts` (convención de Next.js 16), validando la identidad del usuario en el servidor mediante `supabase.auth.getUser()` antes de autorizar rutas privadas.

#### Scenario: Invitado accede a rutas públicas
- **WHEN** un usuario sin sesión visita `/` o `/login`
- **THEN** el sistema permite el acceso normalmente sin forzar redirección de autenticación

#### Scenario: Invitado intenta acceder a rutas privadas
- **WHEN** un usuario sin sesión intenta acceder a `/onboarding`, `/perfil`, `/mis-clases` o `/admin`
- **THEN** `src/proxy.ts` lo redirige a `/login`

#### Scenario: Alumno intenta acceder al panel de Administrador
- **WHEN** un usuario autenticado con rol `student` intenta acceder a `/admin` o cualquiera de sus subrutas
- **THEN** el sistema bloquea el acceso y lo redirige a la vista principal de alumno

#### Scenario: Administrador accede al panel docente
- **WHEN** un usuario autenticado con rol `admin` y perfil completado accede a `/admin`
- **THEN** el sistema permite el acceso al panel administrativo

### Requirement: Cierre de sesión seguro
El sistema SHALL permitir que cualquier usuario autenticado cierre sesión mediante una Server Action que ejecute `supabase.auth.signOut()`, limpie las cookies de sesión y redirija al usuario a la vista pública o `/login`.

#### Scenario: Cierre de sesión desde la aplicación
- **WHEN** un usuario autenticado selecciona "Cerrar sesión"
- **THEN** su sesión es revocada en el servidor, las cookies de autenticación se invalidan y es redirigido a `/` como rol Invitado
