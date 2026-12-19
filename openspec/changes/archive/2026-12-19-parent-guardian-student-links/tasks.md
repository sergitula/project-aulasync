## 1. Base de datos, RLS y tipos
- [x] 1.1 Aplicar migración `add_parent_student_links` en Supabase local, verificar advisors, generar `supabase/prod-patch-change-22.sql` y actualizar `src/types/database.types.ts`.

## 2. Gestión de vínculos en /admin/alumnos
- [x] 2.1 Agregar acciones `linkParentToStudentAction` y `unlinkParentFromStudentAction` en `src/app/admin/alumnos/actions.ts`.
- [x] 2.2 Mostrar badges "Padre / Tutor de ..." y controles para vincular/desvincular en `src/app/admin/alumnos/page.tsx` y `students-manager.tsx`.

## 3. Flujo del Padre/Tutor en /horarios, /mis-clases y /mi-cuenta
- [x] 3.1 Crear helper `src/lib/auth/linked-students.ts` y componente selector `src/components/linked-student-banner.tsx`.
- [x] 3.2 Integrar `targetStudentId` en `/horarios`, `/horarios/actions.ts`, `/mis-clases` y `/mi-cuenta`.

## 4. Validación y commit local en main
- [x] 4.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #22 y commitear en `main`.
