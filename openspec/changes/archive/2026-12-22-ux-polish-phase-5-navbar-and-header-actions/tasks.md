## 1. Fase 5 — Navbar sin redundancia y alineación de acciones
- [x] 1.1 Simplificar `AppNavbarClient`: `Panel docente` como enlace directo a `/admin` en escritorio, etiqueta `Precios` en sub-barra, y ocultar sub-barra en móvil (`hidden md:block`).
- [x] 1.2 En `Agenda`: subir `+ Agregar franja` y `Acciones por rango` a la derecha de las pestañas (quitando `Configuración` duplicado) y envolver la barra de filtros en un recuadro contenedor.
- [x] 1.3 Unificar el encabezado con botones a la derecha en `Cuenta corriente`, `Precios`, `Alumnos` y `Materias`.
- [x] 1.4 Verificar `openspec validate --strict`, `tsc`, `lint`, `npm test`, `npm run build` y `npx playwright test`, archivar Cambio #39 y publicar únicamente en `main`.
