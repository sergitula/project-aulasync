# Cambio #34 — Endurecimiento de cabeceras de seguridad HTTP y CSP en `next.config.ts`

## Por qué
La auditoría de **MDN HTTP Observatory** sobre `https://project-aulasync.vercel.app` reportó ausencia de cabeceras defensivas (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options` y `Referrer-Policy`). Necesitamos incorporarlas de forma segura y compatible con Next.js 16 (`cacheComponents: true` / PPR), Google OAuth, Supabase, avatares de Google y todas las rutas API.

## Qué cambia
1. Configurar `async headers()` en `next.config.ts` para `source: "/(.*)"` con:
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
   - `Content-Security-Policy` estática derivada de los orígenes reales del código (`'self'`, Supabase HTTP/WSS desde `NEXT_PUBLIC_SUPABASE_URL` + `https://*.supabase.co wss://*.supabase.co`, avatares de Google `https://*.googleusercontent.com`, `data:` en imágenes, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `'unsafe-eval'` solo en desarrollo y `upgrade-insecure-requests` solo en producción).
2. No agregar `Cross-Origin-Embedder-Policy: require-corp` ni modificar HSTS/SSL (gestionado por Vercel).
3. Validar con `npm run build`, `npm test`, `npm run lint` y Playwright E2E verificando ausencia de violaciones CSP en consola.
