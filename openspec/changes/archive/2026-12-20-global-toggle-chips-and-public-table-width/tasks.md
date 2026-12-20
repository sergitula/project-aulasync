## 1. Componente reutilizable
- [x] 1.1 Crear `src/components/toggle-chip.tsx` con variantes `pill` y `card`, tonos `default` y `danger`, y soporte completo para `FormData` y `react-hook-form`.

## 2. Reemplazo global y ancho adaptable de tabla `/horarios`
- [x] 2.1 Reemplazar todos los checkboxes nativos en `schedule-admin-client.tsx`, `config-client.tsx`, `ledger-admin-client.tsx`, `pricing-manager.tsx` y `schedule-grid-client.tsx`.
- [x] 2.2 Aplicar ancho mínimo adaptable según `tableDates.length` en la tabla de `src/app/horarios/schedule-grid-client.tsx`.

## 3. Verificación y despliegue
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, archivar Cambio #31 y subir a `main` y `production`.
