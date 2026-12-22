# Diseño Técnico — Cambio #34

## Política CSP estática en `next.config.ts` vs Nonces en `src/proxy.ts`
Según la documentación oficial de Next.js 16 (`node_modules/next/dist/docs/app/guides/content-security-policy.md`), los nonces en `proxy.ts` son incompatibles con Partial Prerendering (`cacheComponents: true`) y desactivan la optimización estática/CDN. Por eso se define una CSP estática en `next.config.ts` (`async headers()`).

## Orígenes reales detectados en `src/`
- **Scripts**: `'self'` + `'unsafe-inline'` (scripts inline de hidratación de Next.js PPR + script anti-FOUC de tema en `src/app/layout.tsx`); `'unsafe-eval'` solo cuando `NODE_ENV === "development"`.
- **Estilos**: `'self'` + `'unsafe-inline'` (Tailwind v4 + estilos inline dinámicos de Sonner y Next.js).
- **Fuentes**: `'self'` (`next/font/google` sirve `Plus_Jakarta_Sans` y `JetBrains_Mono` auto-hospedadas desde `'self'`).
- **Imágenes**: `'self'`, `data:` y `https://*.googleusercontent.com` (avatares de Google en `app-navbar-client.tsx`).
- **Conexiones (`connect-src`)**: `'self'`, el origen exacto de `NEXT_PUBLIC_SUPABASE_URL` (https y wss) si existe, más `https://*.supabase.co` y `wss://*.supabase.co`.
- **Directivas estructurales**: `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, y `upgrade-insecure-requests` únicamente fuera de desarrollo.
