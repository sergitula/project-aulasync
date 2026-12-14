# Tasks

## 1. Sistema de temas Dark/Light (estilo Epixum) y `react-icons`

- [x] 1.1 Configurar `src/app/globals.css` y `src/app/layout.tsx` con soporte `.dark` por defecto, paleta oscura profunda + menta-esmeralda (`#080B10`, `#11161F`, `#6EE7B7`), modo claro armónico y script anti-FOUC en `<head>`.
- [x] 1.2 Actualizar `src/lib/auth/session.ts` y crear `src/components/app-navbar.tsx` + `src/components/app-navbar-client.tsx` (menú agrupado `Panel docente`, toggle Sol/Luna, Avatar de Google con menú de perfil/cierre de sesión y menú móvil `375px`).

## 2. Rediseño visual, iconos, filtro de Cuenta Corriente y terminología limpia

- [x] 2.1 Rediseñar `/login` (`src/app/login/page.tsx` y `google-sign-in-button.tsx`) y `/` (`src/app/page.tsx`) con la estética oscura Epixum + `react-icons` y responsividad hasta `375px`.
- [x] 2.2 Eliminar toda mención a "Cambio de Chip" en `/admin/page.tsx` y `/admin/horarios/schedule-admin-client.tsx`, y agregar columna fija (`sticky left-0`) en las tablas de `/horarios` y `/admin/horarios` para `375px`.
- [x] 2.3 Agregar selector explícito de filtro por alumno en `/admin/cuenta-corriente/ledger-admin-client.tsx` e iconos `react-icons` en paneles clave (`/admin`, `/admin/reportes`, `/precios`, `/mi-cuenta`).

## 3. Verificación de compilación y calidad

- [x] 3.1 Validar Change #6 con `openspec validate "ui-theme-navbar-and-ux-polish" --strict` y verificar todo el proyecto con `npx tsc --noEmit`, `npm run lint` y `npm run build`.

## Workflow follow-up

- Una vez verificado con el usuario, archivar el cambio `ui-theme-navbar-and-ux-polish` con OpenSpec y pasar a la etapa final de tests automatizados juntos.
