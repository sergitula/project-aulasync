## ADDED Requirements

### Requirement: Navegación administrativa sin redundancia y acciones alineadas al encabezado (Fase 5)
El sistema MUST eliminar menús duplicados en el navbar del docente (sub-barra solo en escritorio sin dropdown repetido, menú hamburguesa en móvil) y alinear consistentemente los botones primarios de acción a la derecha del encabezado o barra de pestañas en `Agenda`, `Cuenta corriente`, `Precios`, `Alumnos` y `Materias`, encerrando los filtros de `Agenda` en un recuadro contenedor.

#### Scenario: Navbar del docente en escritorio y móvil
- **WHEN** el docente navega por `/admin/*` en escritorio (`>= md`)
- **THEN** el enlace `Panel docente` del navbar lleva directamente a `/admin` sin abrir un desplegable redundante, y la sub-barra horizontal muestra las 8 secciones (con etiqueta `Precios`).
- **WHEN** el docente navega por `/admin/*` en móvil (`< md`)
- **THEN** la sub-barra horizontal no se renderiza y toda la navegación del panel se accede desde el menú hamburguesa (`☰`).

#### Scenario: Encabezados y barra de filtros consistentes en Panel Docente
- **WHEN** el docente abre `Agenda`, `Cuenta corriente`, `Precios`, `Alumnos` o `Materias`
- **THEN** visualiza el título a la izquierda y los botones de acción alineados a la derecha en la misma cabecera (o a la derecha de las pestañas en `Agenda`), y en `Agenda` los filtros se presentan dentro de un recuadro contenedor uniforme.
