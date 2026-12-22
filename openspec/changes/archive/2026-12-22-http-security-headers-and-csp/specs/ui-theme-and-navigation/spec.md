## ADDED Requirements

### Requirement: Cabeceras de seguridad HTTP y Content Security Policy en `next.config.ts`
Todas las respuestas servidas por la aplicación Next.js (`source: "/(.*)"`) SHALL incluir cabeceras de seguridad HTTP defensivas compatibles con Next.js 16 (`cacheComponents: true`), Google OAuth y Supabase, sin bloquear recursos legítimos ni romper rutas API o redirecciones.

#### Scenario: Verificación de cabeceras en respuestas de páginas y API
- **WHEN** un cliente solicita cualquier ruta de AulaSync
- **THEN** la respuesta incluye `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` y `Content-Security-Policy` con `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `connect-src` habilitado para `'self'` y Supabase (HTTP/WSS), e `img-src` habilitado para `'self'`, `data:` y avatares de Google (`https://*.googleusercontent.com`)
- **AND** no se emite `Cross-Origin-Embedder-Policy: require-corp` ni se fuerza renderizado dinámico con nonces incompatible con Partial Prerendering.
