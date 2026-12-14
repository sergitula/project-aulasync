# Design

## Context

AulaSync tiene los 5 cambios funcionales archivados y operando (23 rutas). Ver `proposal.md` para la motivación y alcance del Cambio #6.

## Goals / Non-Goals

**Goals:**
- Implementar un sistema de diseño Dark (default) + Light con tokens semánticos en Tailwind CSS 4 (`@custom-variant dark (&:where(.dark, .dark *));`) para que cada superficie, borde, texto y botón mantenga alto contraste en ambos modos.
- Simplificar la navegación en escritorio y móvil (`375px`) mediante desplegable `Panel docente`, sub-navegación docente dentro de `/admin/*` y menú de Avatar de Google.
- Integrar iconos `react-icons/lu` y `react-icons/fc`, filtro explícito por alumno en `/admin/cuenta-corriente`, y eliminar toda referencia a *"Cambio de Chip"*.

**Non-Goals:**
- Cambios en base de datos o lógica de negocio.
- Tests automatizados (etapa final).

## Decisions

### 1. Tokens semánticos Dark/Light en `globals.css` + Anti-FOUC
- En Tailwind CSS 4 definimos `@custom-variant dark (&:where(.dark, .dark *));` y tokens CSS (`--bg-app`, `--bg-surface`, `--bg-elevated`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--accent`, `--accent-fg`):
  - **Dark (default)**: `--bg-app: #080B10`, `--bg-surface: #11161F`, `--bg-elevated: #161E29`, `--border-subtle: #222C3A`, `--text-primary: #F1F5F9`, `--text-secondary: #94A3B8`, `--accent: #6EE7B7`, `--accent-fg: #052E22`.
  - **Light**: `--bg-app: #F8FAFC`, `--bg-surface: #FFFFFF`, `--bg-elevated: #F1F5F9`, `--border-subtle: #E2E8F0`, `--text-primary: #0F172A`, `--text-secondary: #475569`, `--accent: #059669`, `--accent-fg: #FFFFFF`.
- Además, incluimos utilidades/overrides globales limpios en `globals.css` para que las tarjetas (`bg-white`, `border-slate-200`, `text-slate-900`, `bg-[#1E3A8A]`, etc.) se adapten automáticamente a la paleta Epixum en `.dark` sin dejar ninguna pantalla ni modal con fondo blanco encandilante!
- En `layout.tsx`, un script inline en `<head>` lee `localStorage.getItem("aulasync.theme")` (por defecto `"dark"`) y agrega/quita `.dark` en `document.documentElement` antes del primer pintado, con `suppressHydrationWarning` en `<html>`.

### 2. Navbar limpia (`AppNavbar` + `AppNavbarClient`) y Sub-nav docente
- `AppNavbar` (Server Component) recibe/obtiene los datos mínimos del usuario (rol, nombre, correo, `avatarUrl` desde `user.user_metadata.avatar_url`) y renderiza `AppNavbarClient`.
- En escritorio:
  - Enlaces principales: `Horarios`, `Precios`, y para autenticados `Mis clases`, `Mi cuenta`.
  - Si `role === "admin"`: desplegable `Panel docente ▾` con iconos para las 7 vistas (`/admin`, `/admin/horarios`, `/admin/cuenta-corriente`, `/admin/precios`, `/admin/alumnos`, `/admin/materias`, `/admin/reportes`).
  - Controles derechos: botón `Sol / Luna` (cambia tema y guarda en `localStorage`) + botón con **Avatar de Google** (o iniciales) que abre un menú desplegable con nombre, correo, rol, enlace a `/perfil` y botón `Cerrar sesión`.
- En móvil (`375px`): menú hamburguesa limpio que despliega todos los enlaces y acciones de perfil en vertical sin desbordes.
- `AdminSubnav` (opcional/compacta en rutas `/admin/*`): barra horizontal desplazable para saltar en 1 clic entre las secciones docentes.

### 3. Rediseño de `/login`, filtro en `/admin/cuenta-corriente` y tablas `375px`
- `/login`: diseño partido en escritorio (columna izquierda con propuesta de valor e iconos `react-icons/lu`, columna derecha con acceso Google usando `FcGoogle` y nota clara), colapsando elegantemente a 1 columna en `375px`.
- `/admin/cuenta-corriente`: selector explícito *"Filtrar por alumno"* arriba del Libro Mayor sincronizado con el clic en filas de saldos.
- Tablas en `/horarios` y `/admin/horarios`: primera columna de horario fija (`sticky left-0 z-10`) para scrollear días cómodamente en `375px`.
