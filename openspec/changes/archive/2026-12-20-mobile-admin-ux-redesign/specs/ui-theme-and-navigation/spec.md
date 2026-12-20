## ADDED Requirements

### Requirement: Jerarquía móvil de acciones y menú táctil en el Panel Docente
El panel administrativo del docente SHALL adaptar su ergonomía en pantallas móviles (`< 768px`, especialmente `360px–430px`) preservando intacta la distribución de escritorio (`md:` / `lg:`).

#### Scenario: Menú táctil MobileActionSheet en Agenda, Alumnos y Precios
- **WHEN** el docente visualiza la Agenda (`/admin/horarios`), Padrón de Alumnos (`/admin/alumnos`) o Admin Precios (`/admin/precios`) desde un dispositivo móvil (`< 768px`)
- **THEN** cada tarjeta muestra únicamente su acción principal con objetivo táctil cómodo (`>= 36px–40px`) y agrupa las acciones secundarias y destructivas en un botón `⋯` que abre un *bottom sheet* accesible (cierre por backdrop o tecla `Escape`, separando acciones destructivas en rojo)
- **AND** en pantallas de escritorio (`>= 768px`) se conservan los botones inline actuales sin alteraciones.

#### Scenario: Filtros colapsables, carriles horizontales y tarjetas de saldo en móvil
- **WHEN** el docente navega Agenda, Configuración, Alumnos, Cuenta Corriente o Resumen en móvil (`< 768px`)
- **THEN** los filtros de Agenda se colapsan bajo un botón `Filtros` con contador de activos junto al selector `Lista / Tabla`, las pestañas/filtros largos se desplazan horizontalmente sin apilarse en múltiples filas, y *Saldos por alumno* en Cuenta Corriente se presenta como tarjetas tocables sin scroll horizontal forzado.
