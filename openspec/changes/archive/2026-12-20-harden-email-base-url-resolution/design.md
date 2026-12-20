# Diseño Técnico — Cambio #32

En `src/lib/email/mailer.ts`:
- `isLocalhostUrl(url)`: detecta `localhost` o `127.0.0.1` (con o sin protocolo/puerto).
- `normalizeOrigin(url)`: garantiza prefijo `https://` si el valor no empieza por `http://` o `https://` y remueve barras finales (`/+$`).
- Prioridad en `getAppBaseUrl()`:
  1. `NEXT_PUBLIC_APP_URL` / `NEXT_PUBLIC_SITE_URL` (ignorando `localhost`/`127.0.0.1` si `VERCEL === "1"`).
  2. `VERCEL_PROJECT_PRODUCTION_URL`.
  3. `VERCEL_URL`.
  4. `"http://localhost:3000"`.
