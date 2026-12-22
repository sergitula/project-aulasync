## Why
En la revisión de las vistas del Panel Docente tras la Fase 4 se identificaron tres mejoras de jerarquía espacial y navegación:
1. Los botones de acción centrados (`+ Agregar franja`, `+ Nueva tarifa`, `+ Agregar materia`, `+ Registrar alumno manual`) rompían el eje visual izquierdo de encabezados, filtros y tarjetas, y la fila de filtros en Agenda flotaba sin contenedor.
2. En el navbar del administrador existía triple redundancia para las mismas 8 secciones: menú desplegable `Panel docente ⌄` en escritorio (duplicando la sub-barra fija cuando ya se está en `/admin/*`) y sub-barra horizontal con scroll en móvil (duplicando el menú hamburguesa `☰` y ocupando espacio vertical).
3. Unificar todas las acciones primarias de creación en la cabecera de cada vista (título a la izquierda, botones a la derecha) crea un patrón coherente en todo el Panel Docente.

## What Changes
- **Navbar del Panel Docente (`src/components/app-navbar-client.tsx`)**:
  - En escritorio (`>= md`): convertir `Panel docente` en enlace directo a `/admin` (sin dropdown duplicado) manteniendo la sub-barra horizontal fija en `/admin/*` para navegar en 1 clic, y renombrar `Admin precios` → `Precios`.
  - En móvil (`< md`): ocultar la sub-barra horizontal (`hidden md:block`) para evitar redundancia con el menú hamburguesa (`☰`) y recuperar espacio vertical.
- **Agenda (`src/app/admin/horarios/schedule-admin-client.tsx`)**:
  - Quitar el botón redundante `Configuración` de la fila de pestañas y subir `+ Agregar franja` y `Acciones por rango` a la derecha de la cápsula `Agenda de turnos | Plantilla semanal` en la misma fila.
  - Envolver la barra de filtros (`Turno`, `Estado`, `Turnos pasados`, `Vista`) dentro de un recuadro contenedor consistente (`rounded-2xl border border-slate-200 bg-white px-4 py-3`).
- **Encabezados con acciones a la derecha (`Cuenta corriente`, `Precios`, `Alumnos`, `Materias`)**:
  - Mover el encabezado (`<h1>` + subtítulo) dentro de los clientes o alinearlo en una cabecera flex con el título a la izquierda y los botones de acción (`+ Registrar pago` / `+ Registrar cargo`, `+ Nueva tarifa` / `Contacto del docente`, `+ Registrar alumno manual`, `+ Agregar materia`) alineados a la derecha en escritorio y apilados limpiamente en móvil.
- Todo el trabajo se aplica y publica exclusivamente en la rama `main` sin tocar `production`.
