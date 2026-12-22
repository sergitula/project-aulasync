## 1. Helpers globales y blindaje anti-duplicados
- [x] 1.1 Crear `src/lib/format-utils.ts`, ajustar `src/lib/format-currency.ts` y agregar/actualizar tests unitarios.
- [x] 1.2 Implementar reclamo atómico en `src/lib/email/send-pending-confirmations.ts` y `src/lib/email/teacher-notifications.ts`.

## 2. Bugs críticos y contradicciones (Fase 1)
- [x] 2.1 Mejorar Vista Tabla en `/horarios` y `Agenda` (`border-r` sticky, divisor Mañana/Tarde, `< Semana anterior | Semana siguiente >`, micro-leyenda `—`) y ocultar `Requiere alta docente` para `isAdmin` en `/horarios`.
- [x] 2.2 Corregir buscador y botón `Vincular tutor` en `Alumnos`, quitar backticks `` `.xlsx` `` y alinear botones en `Reportes`.
- [x] 2.3 Resolver contradicción de badges y duplicación de antelación en `Configuración`, corregir género/cupo/moneda en `Configuración global`, y unificar 24 h en Cuenta Corriente e Historial.

## 3. Verificación Fase 1
- [x] 3.1 Ejecutar `openspec validate --strict`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, archivar Cambio #35 y subir solo a `main`.
