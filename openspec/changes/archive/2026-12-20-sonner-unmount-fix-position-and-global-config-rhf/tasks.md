## 1. Sonner robusto y ubicación inferior
- [x] 1.1 Actualizar `src/components/app-toaster.tsx` a `position="bottom-right"` y agregar `withActionToast` + `showActionResultToast` en `src/lib/use-action-toast.ts`.
- [x] 1.2 Migrar todas las acciones que desmontan filas y todos los modales/acciones directas a `withActionToast` o `toast.success`/`toast.error` en Agenda, Cuenta Corriente, Alumnos, Precios, Materias, Configuración y Horarios.

## 2. React Hook Form en Configuración global y modalidad Estricta
- [x] 2.1 Migrar formularios de *Configuración global* y *Recordatorios a alumnos* en `src/app/admin/configuracion/config-client.tsx` a `react-hook-form` + `noValidate` + `<FieldError />`, corrigiendo la regla del cupo en modo Estricto (`1`) vs Mixto (`2–20`) y agregando `revalidatePath("/admin/configuracion")` en `updateAppSettings`.

## 3. Verificación y despliegue
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npx playwright test --workers=2`, archivar Cambio #29 y subir a `main` y `production`.
