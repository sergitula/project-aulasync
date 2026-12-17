## 1. Base de datos y patch de producción
- [x] 1.1 Aplicar migración `add_profile_teacher_notes` (`profiles.teacher_notes`), crear `supabase/prod-patch-change-14.sql` y regenerar `src/types/database.types.ts`.

## 2. Nivel / Notas privadas en /admin/alumnos
- [x] 2.1 Soportar `teacher_notes` en `src/app/admin/alumnos/actions.ts` y mostrar campo editable + vista discreta en `src/app/admin/alumnos/students-manager.tsx`.

## 3. Reporte Integral Excel de 3 hojas
- [x] 3.1 Crear `src/app/api/admin/reportes/integral/route.ts` generando las hojas `Agenda Semanal`, `Alumnos y Pagos` y `Panel Resumen` con fórmulas Excel reales.
- [x] 3.2 Agregar el 3er botón de descarga en `src/app/admin/reportes/reports-client.tsx`.

## 4. Validación final y despliegue
- [x] 4.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #14 y subir a `main` y `production`.
