# database-schema Specification

## Purpose

Definir el esquema relacional inicial de AulaSync en PostgreSQL (Supabase), sus restricciones de integridad, trigger automático de perfiles con vinculación por correo, índices y políticas de Row Level Security (RLS) para los roles Invitado, Alumno y Administrador.

## Requirements

### Requirement: Esquema relacional inicial de tablas base
El sistema SHALL crear en el esquema `public` de Supabase las tablas relacionales base necesarias para la operación de la plataforma: `profiles`, `subjects`, `app_settings`, `schedule_templates`, `schedule_slots`, `bookings`, `pricing_items` y `ledger_entries`, con claves primarias UUID, claves foráneas con integridad referencial, columnas de auditoría (`created_at`, `updated_at`) e índices sobre claves foráneas y columnas de filtrado frecuente.

#### Scenario: Tablas base creadas con integridad referencial
- **WHEN** se aplica la migración inicial sobre el proyecto Supabase `clases-particulares`
- **THEN** existen todas las tablas base (`profiles`, `subjects`, `app_settings`, `schedule_templates`, `schedule_slots`, `bookings`, `pricing_items`, `ledger_entries`) con sus tipos, restricciones `CHECK` y relaciones de clave foránea activas

#### Scenario: Registro único de configuración global con zona horaria y moneda
- **WHEN** se inicializa la tabla `app_settings`
- **THEN** existe un registro por defecto con modalidad de cupo estricta (`strict`), cupo mixto por defecto configurable, antelación de alerta de confirmación por correo en 120 minutos (2 horas), zona horaria `America/Argentina/Buenos_Aires` y moneda `ARS`

#### Scenario: Integridad en reservas y tarifa base sugerida
- **WHEN** se crean las tablas `bookings` y `pricing_items`
- **THEN** `bookings` impide reservas activas duplicadas del mismo alumno en la misma franja mediante índice único parcial y garantiza unicidad en `confirmation_token`, mientras que `pricing_items` permite marcar una única tarifa base vigente sugerida (`is_default_base_rate`)

### Requirement: Creación y vinculación automática de perfil al registrarse usuario
El sistema SHALL permitir que `public.profiles` almacene perfiles creados manualmente por el docente (`auth_user_id` nulo) y SHALL sincronizar automáticamente vía trigger sobre `auth.users` cada nuevo usuario de Google, vinculándolo por correo electrónico si ya existía un perfil manual o creando un nuevo registro con `role = 'student'` y `profile_completed = false`.

#### Scenario: Primer ingreso de usuario nuevo desde Supabase Auth
- **WHEN** Supabase Auth inserta un nuevo registro en `auth.users` cuyo correo no existe en `public.profiles`
- **THEN** se inserta automáticamente un registro en `public.profiles` con `auth_user_id = auth.users.id`, `email` normalizado en minúsculas, `role = 'student'` y `profile_completed = false`

#### Scenario: Primer ingreso de alumno previamente cargado manualmente por el docente
- **WHEN** Supabase Auth inserta un nuevo registro en `auth.users` cuyo correo coincide (sin distinguir mayúsculas) con un registro existente en `public.profiles` con `auth_user_id IS NULL`
- **THEN** el trigger vincula `auth_user_id = auth.users.id` sobre el perfil existente conservando sus datos reales, reservas y movimientos de cuenta corriente

### Requirement: Row Level Security (RLS) obligatorio por rol
El sistema SHALL habilitar Row Level Security (`ENABLE ROW LEVEL SECURITY`) en todas las tablas del esquema `public`, utilizando cláusulas `TO anon` y `TO authenticated` (sin usar la función deprecada `auth.role()` ni `user_metadata` para decisiones de autorización).

#### Scenario: Acceso de rol Invitado (`anon`) sin exposición de datos personales
- **WHEN** un visitante sin sesión consulta la base de datos con rol `anon`
- **THEN** solo puede leer registros públicos habilitados (materias activas, cartelera de precios/promociones activas, configuración pública y disponibilidad horaria sin datos personales de alumnos) y recibe denegación al intentar leer `profiles`, `bookings` o `ledger_entries`

#### Scenario: Aislamiento de datos para rol Alumno (`student`)
- **WHEN** un alumno autenticado consulta o actualiza `profiles`, `bookings` o `ledger_entries`
- **THEN** solo puede leer sus propios registros vinculados a su `auth_user_id`, puede actualizar únicamente sus datos personales (`first_name`, `last_name`, `whatsapp`, `profile_completed`) sin poder escalar su propio campo `role` a `admin`, y no puede ver ni modificar registros de otros alumnos

#### Scenario: Control total para rol Administrador (`admin`)
- **WHEN** un usuario con rol `admin` verificado en `public.profiles` accede a cualquier tabla del esquema `public`
- **THEN** puede consultar, insertar, actualizar y eliminar registros de alumnos (incluidos alumnos manuales), plantillas, horarios, inscripciones, precios y cuenta corriente según las políticas administrativas

### Requirement: Verificación de seguridad y rendimiento en Supabase
El sistema SHALL pasar sin alertas críticas los advisors de seguridad y rendimiento de Supabase (`get_advisors`) tras aplicar el esquema inicial.

#### Scenario: Revisión de advisors post-migración
- **WHEN** se ejecuta la auditoría de advisors de Supabase sobre el esquema inicial
- **THEN** ninguna tabla expuesta carece de RLS, ninguna función `SECURITY DEFINER` queda expuesta innecesariamente en `public` con permisos abiertos, y los predicados RLS usan `(select auth.uid())` para evitar reevaluaciones por fila
