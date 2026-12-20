# Cambio #32 — Blindaje de resolución de URL base en correos transaccionales (`getAppBaseUrl`)

## Por qué
`getAppBaseUrl()` en `src/lib/email/mailer.ts` solo leía `NEXT_PUBLIC_APP_URL` y, si faltaba o quedaba copiada desde `.env` local como `http://localhost:3000`, todos los enlaces de confirmación y cancelación enviados desde Vercel apuntaban a `localhost:3000`.

## Qué cambia
1. Actualizar `getAppBaseUrl()` en `src/lib/email/mailer.ts` para:
   - Usar `NEXT_PUBLIC_APP_URL` (o `NEXT_PUBLIC_SITE_URL`) si está configurada y es válida.
   - Si el proceso corre en Vercel (`process.env.VERCEL === "1"`) y la variable falta o apunta por error a `localhost` / `127.0.0.1`, resolver automáticamente `https://${VERCEL_PROJECT_PRODUCTION_URL}` (o `https://${VERCEL_URL}`).
   - Normalizar barras finales y protocolo `https://` cuando el valor viene sin esquema.
   - Mantener `http://localhost:3000` únicamente como respaldo en entorno local.
2. Agregar pruebas unitarias en `tests/unit/email-base-url.test.ts` validando todos los escenarios (local, producción configurada, Vercel sin variable, Vercel con `localhost` accidental y preview).
