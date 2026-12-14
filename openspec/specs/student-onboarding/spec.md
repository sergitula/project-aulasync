# student-onboarding Specification

## Purpose

Definir el flujo obligatorio de onboarding de datos reales (Nombre real, Apellido y número de WhatsApp) tras el primer inicio de sesión con Google, así como la edición posterior de datos personales por parte del alumno y del administrador.

## Requirements

### Requirement: Redirección obligatoria a onboarding en primer ingreso
El sistema SHALL redirigir automáticamente a `/onboarding` a todo usuario autenticado cuyo perfil en `public.profiles` tenga `profile_completed = false` al intentar navegar a cualquier ruta privada de la aplicación.

#### Scenario: Usuario nuevo autenticado por primera vez con Google
- **WHEN** un usuario inicia sesión con Google por primera vez y su perfil tiene `profile_completed = false`
- **THEN** el sistema lo dirige a `/onboarding` y no le permite acceder a rutas privadas de alumno hasta completar sus datos reales

#### Scenario: Usuario con perfil ya verificado visita `/onboarding`
- **WHEN** un usuario autenticado cuyo perfil ya tiene `profile_completed = true` navega manualmente a `/onboarding`
- **THEN** el sistema lo redirige automáticamente a su vista principal (o `/admin` si es administrador)

### Requirement: Captura y validación de datos reales en onboarding
El sistema SHALL presentar en `/onboarding` un formulario claro y rápido que muestre el correo electrónico extraído de Google (solo lectura, como canal activo de notificaciones) y solicite obligatoriamente **Nombre real**, **Apellido** y **número de WhatsApp**, validando los datos en servidor antes de persistirlos.

#### Scenario: Envío válido de datos reales en onboarding
- **WHEN** el usuario ingresa Nombre real no vacío, Apellido no vacío y un número de WhatsApp válido y envía el formulario
- **THEN** la Server Action valida y guarda `first_name`, `last_name`, `whatsapp` y marca `profile_completed = true` en `public.profiles`, y redirige al usuario a su panel principal

#### Scenario: Envío con campos faltantes o WhatsApp inválido
- **WHEN** el usuario envía el formulario de `/onboarding` con Nombre real vacío, Apellido vacío o un formato de WhatsApp inválido
- **THEN** el sistema rechaza la operación, mantiene `profile_completed = false` y muestra mensajes de validación específicos por campo sin perder los valores ya tipeados

### Requirement: Edición posterior de datos personales
El sistema SHALL ofrecer una vista `/perfil` para que el alumno autenticado consulte su correo electrónico registrado y edite posteriormente su Nombre real, Apellido y número de WhatsApp, reflejando los cambios inmediatamente en `public.profiles`.

#### Scenario: Alumno actualiza sus datos personales desde `/perfil`
- **WHEN** un alumno con perfil completado modifica su Nombre real, Apellido o número de WhatsApp en `/perfil` y guarda los cambios
- **THEN** el sistema valida y actualiza `public.profiles` para su propio `id`, conserva intacto su `role` y `email`, y muestra confirmación de guardado

#### Scenario: Base de permisos para edición por el Administrador
- **WHEN** el docente (rol `admin`) necesita corregir el Nombre real, Apellido o número de WhatsApp de un alumno
- **THEN** las políticas RLS de `public.profiles` y la capa de datos permiten al rol `admin` actualizar dichos campos para cualquier alumno
