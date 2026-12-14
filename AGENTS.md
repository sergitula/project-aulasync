# Reglas del Proyecto — AulaSync (`project-aulasync`)

Este repositorio sigue **Spec-Driven Development (SDD)** con **OpenSpec** para construir la *Plataforma de Gestión de Turnos, Clases Particulares y Cuenta Corriente*. La especificación base permanente se encuentra en [`openspec/project.md`](openspec/project.md).

## 1. Flujo Spec-Driven Development (OpenSpec)

- **Sin código sin propuesta aprobada**: No escribir código de aplicación, ni modificar archivos en `src/`, ni ejecutar migraciones en Supabase sin contar primero con un cambio OpenSpec (`openspec/changes/<nombre-cambio>/`) con sus artefactos completos (`proposal.md`, `specs/`, `design.md`, `tasks.md`) y la **aprobación explícita del usuario**.
- **Un cambio a la vez**: Mantener cada cambio enfocado, trazable y verificable antes de archivarlo con OpenSpec.
- **Tests diferidos al final**: Omitir la creación y ejecución de tests automatizados durante la implementación de cada cambio; reservar los tests para la etapa final una vez que toda la aplicación esté funcionando correctamente, para revisarlos y ejecutarlos junto con el usuario.
- **Idioma**: Redactar los artefactos de OpenSpec, documentación del proyecto e interfaz de usuario en **español** (conservando identificadores técnicos, tablas, columnas y código en inglés cuando corresponda a buenas prácticas).

## 2. Stack y Convenciones Técnicas

- **Next.js 16 (App Router) + React 19 + TypeScript**:
  - Respetar las APIs vigentes de Next.js 16 consultando `node_modules/next/dist/docs/` antes de implementar (por ejemplo, usar `src/proxy.ts` en lugar del archivo deprecado `middleware.ts`).
  - Usar Server Components por defecto, Server Actions y Route Handlers para lógica de negocio, autenticación y envío de correos.
- **Supabase (PostgreSQL + Auth + RLS)**:
  - Proyecto conectado vía Supabase MCP (`clases-particulares`, ref `eivpfrshtylstydlxrpy`).
  - Utilizar `@supabase/ssr` y `@supabase/supabase-js` con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Nunca exponer `service_role` ni secretos en el cliente.
  - **Seguridad y RLS obligatorios**: Habilitar Row Level Security (`ENABLE ROW LEVEL SECURITY`) en todas las tablas del esquema `public`. Nunca depender de `user_metadata` para autorización; validar sesión en servidor con `supabase.auth.getUser()` / `getClaims()` y aplicar políticas explícitas con `TO authenticated` / `TO anon` y verificación de pertenencia o rol.
  - Verificar advisors de seguridad y rendimiento (`get_advisors` vía Supabase MCP) después de cada cambio de esquema.

## 3. Reglas de Dominio y Canales de Notificación

- **Correo electrónico como único canal activo**: Todas las notificaciones automáticas (confirmación de asistencia, liberación de cupo, avisos de suspensión con horarios alternativos) se envían 100% por correo electrónico transaccional desde Node.js (Resend o Nodemailer).
- **WhatsApp solo como extensión futura**: No implementar integraciones ni envíos por WhatsApp en el alcance actual. Sin embargo, el campo `whatsapp` se captura y conserva en el perfil del usuario desde el Onboarding para dejar la base de datos preparada.
- **Privacidad de invitados**: Los usuarios sin sesión pueden ver la grilla de disponibilidad y la cartelera de precios/promociones, pero nunca datos personales de otros alumnos.
- **Cuenta corriente (Libro Mayor)**: Las reservas no generan deuda; únicamente las clases marcadas como `"Dictada"` por el docente generan cargos (precargando la tarifa base vigente de precios/promociones con monto libremente editable por el docente, sin referencias públicas a descuentos particulares), y los pagos admiten montos flexibles (señas, pagos parciales, totales o adelantados).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
