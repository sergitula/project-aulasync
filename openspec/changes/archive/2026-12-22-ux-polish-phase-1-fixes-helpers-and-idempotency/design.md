# Diseño Técnico — Cambio #35 (Fase 1)

- `src/lib/format-utils.ts`: utilidades puras (`pluralize`, `formatArPhone`, `formatDateTime24h`, `formatDateTimeFull24h`, `formatIsoDateShort`).
- `src/lib/format-currency.ts`: elimina `\u00A0` / espacios tras `$` para ARS (`$8.000`) preservando decimales cuando existan.
- Reclamo atómico en Supabase: `.update({ confirmation_sent_at: claimedAt }).eq("session_group_id", sessionId).is("confirmation_sent_at", null).select("id")` antes de `sendTransactionalEmail`. Si `claimed.length === 0`, `continue`. Si `result.status !== "sent"`, rollback a `null` sobre esos `id`s.
- En `updateAppSettings`, si `confirmation_lead_minutes` no llega en `FormData` (al quitarlo de Tab 3), conserva el valor vigente en BD en lugar de sobrescribirlo.
