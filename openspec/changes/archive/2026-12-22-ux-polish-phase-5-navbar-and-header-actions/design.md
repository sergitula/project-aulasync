# Diseño técnico — Fase 5 (Navbar sin redundancia y encabezados con acciones)

## 1. Navbar (`src/components/app-navbar-client.tsx`)
- Reemplazar el dropdown `adminMenuOpen` / `adminMenuRef` por un `<Link href="/admin">` directo en escritorio (`md:flex`).
- Cambiar `ADMIN_ITEMS` label `"Admin precios"` → `"Precios"`.
- Agregar `hidden md:block` al contenedor de la sub-barra `/admin/*` para ocultarla en móvil (`< md`), dejando únicamente el menú hamburguesa (`☰`) que ya contiene las 8 rutas administrativas.

## 2. Agenda (`src/app/admin/horarios/schedule-admin-client.tsx`)
- En la barra superior de pestañas (`flex flex-col gap-3 md:flex-row md:items-center md:justify-between`), mostrar `Agenda de turnos | Plantilla semanal` a la izquierda y `+ Agregar franja` + `Acciones por rango` a la derecha cuando `tab === "agenda"`, eliminando el botón duplicado `Configuración`.
- Envolver el bloque de filtros de escritorio (y su equivalente colapsable en móvil) en un recuadro `rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs` alineado al estilo de la barra de período de `Reportes Excel`.

## 3. Encabezados con acciones a la derecha
- En `Cuenta corriente`, `Precios`, `Alumnos` y `Materias`, renderizar la cabecera de página (`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between`) dentro del Client Component correspondiente (eliminando el `<div>` de encabezado duplicado del Server Component `page.tsx`), manteniendo exactamente el mismo `<h1>` y subtítulo a la izquierda y los botones de acción a la derecha.
