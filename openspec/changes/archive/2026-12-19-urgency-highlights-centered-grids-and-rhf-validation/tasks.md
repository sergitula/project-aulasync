## 1. Helpers de urgencia y validación
- [x] 1.1 Instalar `react-hook-form` y crear `src/lib/session-urgency.ts`, `src/lib/validations/forms.ts` y `src/components/field-error.tsx`.

## 2. Urgencia en /admin y tarjetas centradas
- [x] 2.1 Crear `src/app/admin/upcoming-sessions-panel.tsx` con filtro `Solo hoy` por defecto y semáforo de urgencia, integrándolo en `src/app/admin/page.tsx`.
- [x] 2.2 Centrar tarjetas huérfanas en `/admin` y `/precios`.

## 3. Validación campo por campo con react-hook-form
- [x] 3.1 Integrar validación inline campo por campo en Onboarding/Perfil, Alumnos, Cuenta Corriente, Precios, Configuración y Horarios.

## 4. Validación y commit local en main
- [x] 4.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, archivar Cambio #23 y commitear en `main`.
