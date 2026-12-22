## 1. Base de datos y tipos
- [x] 1.1 Aplicar migración en Supabase (`add_site_operational_controls_and_maintenance_allowlist`), crear `supabase/prod-patch-operacion-plataforma.sql`, regenerar `src/types/database.types.ts` y verificar `get_advisors`.

## 2. Mantenimiento y controles de servidor
- [x] 2.1 Integrar verificación de mantenimiento en `src/lib/supabase/proxy.ts` y crear `src/app/mantenimiento/page.tsx`.
- [x] 2.2 Validar `student_booking_enabled` y `recess_enabled` en `src/app/horarios/actions.ts` (`bookSlotAction`).
- [x] 2.3 Agregar Server Actions en `src/app/admin/configuracion/actions.ts` para guardar estado operativo y agregar/quitar correos de prueba dinámicamente.

## 3. Interfaz y experiencia de usuario
- [x] 3.1 Agregar tarjeta `Disponibilidad y estado del sitio` en `Configuración → Global` con modal de confirmación al activar mantenimiento y gestor dinámico de correos de prueba.
- [x] 3.2 Mostrar aviso de receso en el espacio libre de la landing (`src/app/page.tsx`), banners de receso / solo lectura con WhatsApp en `/horarios` (`page.tsx` y `schedule-grid-client.tsx`) y cintas de estado en `AppNavbar`.
- [x] 3.3 Corregir el botón `Cambiar a vista Alumno` / `Volver a vista Docente` en `src/app/auth/actions.ts` y `src/components/app-navbar-client.tsx`.

## 4. Validación y publicación en `main`
- [x] 4.1 Verificar `openspec validate --strict`, `tsc`, `lint`, `npm test`, `npm run build` y `npx playwright test`, archivar el cambio y subir únicamente a `main`.
