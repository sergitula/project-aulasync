## 1. Base de datos y patch de producción
- [x] 1.1 Aplicar migración `add_booking_modality` en Supabase (`bookings.modality` + RPCs actualizados), generar `supabase/prod-patch-change-13.sql` y regenerar `src/types/database.types.ts`.

## 2. Precios con textareas amplios
- [x] 2.1 Reemplazar inputs de Descripción y Condiciones por `<textarea>` en `src/app/admin/precios/pricing-manager.tsx` y agregar `whitespace-pre-line` en `src/app/precios/page.tsx`.

## 3. /horarios y /mis-clases
- [x] 3.1 Agregar aviso claro de confirmación obligatoria (correo o WhatsApp), selector Presencial/Virtual y checkboxes de datos propios en `src/app/horarios/page.tsx`, `actions.ts` y `schedule-grid-client.tsx`.
- [x] 3.2 Mostrar badge de modalidad en `src/app/mis-clases/page.tsx` y en correos de recordatorio.

## 4. /admin/horarios
- [x] 4.1 Agregar filtros `Todos`/`Mañana`/`Tarde`, selector Presencial/Virtual en `+ Inscribir alumno` y casilla `Modalidad` en `"Mostrar en celdas"` en `src/app/admin/horarios/page.tsx`, `actions.ts` y `schedule-admin-client.tsx`.

## 5. Validación final y despliegue
- [x] 5.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #13 y subir a `main` y `production`.
