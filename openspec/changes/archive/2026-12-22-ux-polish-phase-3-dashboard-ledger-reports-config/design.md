# Diseño técnico — Fase 3 (Pulido UX/UI del Panel Docente)

## Estrategia
1. **Reutilización estricta de helpers y componentes de Fase 1**:
   - `pluralize`, `formatIsoDateShort`, `formatDateTime24h`, `formatDateTimeFull24h` de `src/lib/format-utils.ts`.
   - `CountBadge` de `src/components/count-badge.tsx`.
   - `formatCurrency` compacto de `src/lib/format-currency.ts` combinado con `tabular-nums`.
2. **Jerarquía de botones y semántica de color**:
   - Un solo botón sólido primario por vista/barra de acciones (`bg-[#0F766E]` / `bg-[#1E3A8A]` mapeado a menta en dark mode).
   - Acciones secundarias en contorno neutro; advertencias reversibles (`Resetear ganancias`, `Desactivar`, `Ocultar`) en ámbar suave; destructivas (`Eliminar`, `Anular`, `Limpiar historial`) en rojo o ghost con hover rojo.
3. **Preservación de lógica y compatibilidad**:
   - Ningún cambio en Server Actions, esquemas de Supabase, cálculos de saldos o exportaciones Excel.
   - En `Movimientos` de Cuenta corriente, la limpieza visual de paréntesis anidados en notas autogeneradas se aplica únicamente en la capa de presentación sin alterar los textos persistidos en BD.
