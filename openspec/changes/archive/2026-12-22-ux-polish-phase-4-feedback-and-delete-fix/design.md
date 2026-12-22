# Diseño técnico — Fase 4 (Ajustes tras revisión en vivo y fix de eliminación/re-registro)

## 1. Blindaje de eliminación y re-registro de alumnos
- `src/app/admin/alumnos/actions.ts` (`deleteStudentByAdmin`): antes de invocar `admin_delete_student`, leer `auth_user_id` del perfil; tras borrar exitosamente el perfil en `public.profiles`, invocar `createServiceRoleClient().auth.admin.deleteUser(authUserId)` dentro de un `try/catch` (no falla si el entorno local carece de `SUPABASE_SERVICE_ROLE_KEY`).
- `src/app/onboarding/actions.ts` (`completeOnboarding`): si el `UPDATE` en `profiles` devuelve 0 filas (p. ej. usuario de Auth cuya fila en `profiles` había sido eliminada previamente), usar `createServiceRoleClient()` para insertar la fila nueva en `public.profiles` con `auth_user_id: user.id`, `email: user.email`, `role: "student"`, `profile_completed: true`, `can_book: false`, `is_active: true`, garantizando recuperación automática sin migraciones SQL extra.

## 2. Unificación de guardado en Configuración → Alumnos
- Nuevo Server Action `updateStudentNotificationSettingsAction` en `src/app/admin/configuracion/actions.ts` que guarda atómicamente en `app_settings` (`id = 1`): `reminder_dispatch_mode`, `confirmation_lead_minutes`, `notify_student_on_admin_add` y `notify_student_on_admin_remove`, preservando la validación de antelación (15–1440 min) cuando el modo es `automatic`.

## 3. Estética modo oscuro y componentes
- `src/app/globals.css`: agregar `.bg-slate-50\/60` y reglas `html.dark .hover\:bg-*-50:hover` + `hover:bg-*-100:hover` en tonos translúcidos oscuros.
- Tablas en `/horarios` y `/admin/horarios`: `border-separate border-spacing-0`, `text-slate-700 dark:text-slate-200`, fila separadora `Turno tarde` condicionada a `shiftFilter === "all"`.
- Cápsula segmentada unificada en `Agenda`, `/horarios`, `Alumnos` y `Reportes`, tarjetas de `Precios` en `md:grid-cols-2`, formulario colapsable centrado en `Materias` y selector radio-card con botón único centrado en `Reportes`.
