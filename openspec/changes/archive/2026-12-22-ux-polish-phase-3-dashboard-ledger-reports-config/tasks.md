## 1. Fase 3 — Pantallas administrativas del Panel Docente
- [x] 1.1 Pulir `Resumen` (`src/app/admin/page.tsx` y `src/app/admin/upcoming-sessions-panel.tsx`): chip de modalidad, pluralización, `CountBadge` en filtros y grilla 3×2 + barra inferior para Configuración.
- [x] 1.2 Pulir `Cuenta corriente` (`src/app/admin/cuenta-corriente/page.tsx` y `ledger-admin-client.tsx`): sin paréntesis, alcance unificado, botones cortos, `CountBadge`, notas limpias, dirección con `tabular-nums` y `Anular` ghost.
- [x] 1.3 Pulir `Precios` (`src/app/admin/precios/page.tsx` y `pricing-manager.tsx`): título limpio, botones primario/secundario, `CountBadge`, pill `Visible`/`Oculta`, `Condiciones` diferenciadas y `Eliminar` separado.
- [x] 1.4 Pulir `Materias` (`src/app/admin/materias/subjects-manager.tsx`): `CountBadge` y tooltip + hover ámbar en `Desactivar`.
- [x] 1.5 Pulir `Reportes Excel` (`src/app/admin/reportes/reports-client.tsx`): rango `DD/MM/YYYY`, badges limpios, 3 bullets escaneables por tarjeta y jerarquía de botones.
- [x] 1.6 Pulir `Configuración` (`src/app/admin/configuracion/config-client.tsx`): tabs limpias con `CountBadge`, sección separada de envío manual, textos limpios en `Docente` e ícono de papelera en `Limpiar historial`.
- [x] 1.7 Verificar `openspec validate --strict`, `tsc`, `lint`, `npm test`, `npm run build` y `npx playwright test`, archivar Cambio #37 y subir solo a `main`.
