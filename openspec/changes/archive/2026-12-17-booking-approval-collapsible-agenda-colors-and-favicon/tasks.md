## 1. Base de datos y patch de producción
- [x] 1.1 Aplicar migración `add_profile_can_book` en Supabase (`profiles.can_book`, trigger anti-escalada, `book_consecutive_slots_multi`, `admin_mark_session_taught`), crear `supabase/prod-patch-change-15.sql` y regenerar `src/types/database.types.ts`.

## 2. Favicon oficial de AulaSync
- [x] 2.1 Crear `src/app/icon.svg` y eliminar `src/app/favicon.ico`.

## 3. Habilitación docente en Alumnos, Resumen Admin y Horarios
- [x] 3.1 Actualizar `src/app/admin/alumnos/actions.ts` y `students-manager.tsx` con filtro `Pendientes de alta`, badges y botón `Habilitar reservas` / `Pausar reservas`.
- [x] 3.2 Mostrar alerta de alumnos pendientes en `src/app/admin/page.tsx`.
- [x] 3.3 Pasar `canBook` a `ScheduleGridClient` en `src/app/horarios/page.tsx` y mostrar aviso claro + bloqueo de reserva cuando `!canBook`.

## 4. Paneles desplegables y paleta por alumno en /admin/horarios
- [x] 4.1 Colapsar "Agregar franja puntual" y "Acciones por rango" en botones desplegables y aplicar paleta de colores por alumno en `src/app/admin/horarios/schedule-admin-client.tsx`.

## 5. Validación final y despliegue
- [x] 5.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #15 y subir a `main` y `production`.
