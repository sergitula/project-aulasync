# Proposal

## Why

Con todas las funcionalidades principales de AulaSync completas, la aplicación necesita elevar su calidad visual y usabilidad: adoptar un sistema de temas **Modo Oscuro por defecto** (inspirado en estética oscura moderna con acentos menta-esmeralda) + **Modo Claro**, descongestionar la barra de navegación agrupando las herramientas administrativas bajo `Panel docente`, mostrar el avatar de Google con menú de perfil, sumar iconos consistentes (`react-icons`), filtrar movimientos por alumno puntual en Cuenta Corriente, eliminar menciones a "Cambio de Chip" y asegurar responsividad impecable hasta pantallas de `375px`.

## What Changes

- **Sistema de temas Oscuro (default) y Claro**:
  - Variables CSS semánticas y soporte `.dark` en Tailwind CSS 4 con paleta oscura profunda (`#080B10` / `#11161F` / `#6EE7B7`) y modo claro armónico (`#F8FAFC` / `#FFFFFF` / `#059669`), sin parpadeo inicial (anti-FOUC) y toggle Sol/Luna persistido en `localStorage`.
- **Navbar rediseñada, Menú "Panel docente" y Avatar de Google**:
  - Barra principal limpia agrupando *Resumen*, *Agenda*, *Cuenta corriente*, *Precios*, *Alumnos*, *Materias* y *Reportes* dentro de un desplegable **`Panel docente`** (más sub-navegación compacta dentro de `/admin/*`).
  - Foto de perfil de Google (`user_metadata.avatar_url` con fallback a iniciales) que despliega un menú con datos de cuenta, acceso a **Mi perfil** y **Cerrar sesión**.
  - Menú móvil responsivo optimizado hasta `375px` de ancho.
- **Iconografía con `react-icons` y rediseño de `/login`**:
  - Iconos consistentes (`react-icons/lu` y `react-icons/fc`) en navegación, acciones, alertas, métricas y pantalla `/login` con layout partido en escritorio.
- **Mejoras funcionales puntuales**:
  - Selector explícito de **filtro por alumno** en `/admin/cuenta-corriente` para consultar el detalle puntual de un alumno.
  - Eliminación de todas las referencias a *"Cambio de Chip"* en la interfaz, dejando únicamente **Modalidad Estricta** y **Modalidad Mixta**.
  - Columnas de horario fijas (`sticky left-0`) en tablas semanales para uso cómodo en `375px`.

## Capabilities

### New Capabilities
- `ui-theme-and-navigation`: Sistema de temas Oscuro (default) y Claro persistido, navegación limpia con menú agrupado `Panel docente`, avatar de Google con menú de perfil, iconografía `react-icons`, filtro explícito por alumno en Cuenta Corriente, terminología limpia (Estricta/Mixta) y responsividad hasta `375px`.

### Modified Capabilities
<!-- Sin cambios de contrato en capacidades previas. -->

## Impact

- **Dependencias**: `react-icons`.
- **Código Next.js (`src/`)**: `src/app/globals.css`, `src/app/layout.tsx`, `src/components/app-navbar.tsx` (+ cliente interactivo), `src/components/admin-subnav.tsx`, `src/app/login/page.tsx`, `src/app/page.tsx`, `src/app/admin/cuenta-corriente/ledger-admin-client.tsx`, `src/app/admin/horarios/schedule-admin-client.tsx`, `src/app/horarios/schedule-grid-client.tsx` y demás vistas para soporte dark/light + `375px`.
- **Base de datos**: Sin cambios de esquema.
