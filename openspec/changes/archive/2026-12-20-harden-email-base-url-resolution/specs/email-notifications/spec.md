## ADDED Requirements

### Requirement: Resolución segura de URL base para enlaces en correos transaccionales
La función `getAppBaseUrl()` SHALL resolver siempre una URL pública válida en despliegues de Vercel, evitando generar enlaces hacia `localhost` o `127.0.0.1` en producción.

#### Scenario: Despliegue en Vercel sin NEXT_PUBLIC_APP_URL o con localhost accidental
- **WHEN** el servidor envía un correo transaccional desde Vercel (`VERCEL=1`) y `NEXT_PUBLIC_APP_URL` está ausente o apunta a `localhost` / `127.0.0.1`
- **THEN** `getAppBaseUrl()` descarta la dirección local y utiliza `https://${VERCEL_PROJECT_PRODUCTION_URL}` (o `https://${VERCEL_URL}` como respaldo)
- **AND** en entorno local sin `VERCEL=1` conserva `http://localhost:3000` como respaldo por defecto.
