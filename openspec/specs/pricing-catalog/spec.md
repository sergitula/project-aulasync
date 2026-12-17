# pricing-catalog Specification

## Purpose

Definir la cartelera pública de precios, packs y promociones accesible para Invitados y Alumnos, junto con su administración docente y la designación de la tarifa base sugerida por hora.

## Requirements

### Requirement: Cartelera pública de precios y promociones
El sistema SHALL mostrar en `/precios` el listado de materias activas que dicta el docente (`public.subjects`), todas las tarifas por clase, packs y promociones activas (`is_active = true`) ordenadas por `sort_order`, y un resumen de modalidad de trabajo, accesibles tanto para Invitados sin sesión como para Alumnos autenticados.

#### Scenario: Invitado consulta la cartelera de precios
- **WHEN** un visitante sin sesión abre `/precios`
- **THEN** visualiza las materias activas dictadas, los ítems activos con sus tarifas y condiciones y la modalidad de clases sin requerir inicio de sesión

### Requirement: Administración docente de precios y tarifa base sugerida
El sistema SHALL permitir al Administrador crear, editar, reordenar, activar/desactivar ítems en `public.pricing_items` desde `/admin/precios`, así como designar un único ítem como tarifa base sugerida por hora (`is_default_base_rate = true`) para precargar el monto al marcar clases dictadas.

#### Scenario: Docente marca una tarifa como base por hora
- **WHEN** el Administrador designa una tarifa de clase individual como tarifa base sugerida
- **THEN** el sistema marca `is_default_base_rate = true` en ese ítem y desmarca automáticamente cualquier tarifa base anterior

### Requirement: Campos de texto multilínea amplios para descripciones y condiciones de tarifas
El sistema SHALL proveer controles `<textarea>` amplios y redimensionables para **Descripción** y **Condiciones** al crear o editar tarifas en `/admin/precios`, preservando saltos de línea al mostrarse en la cartelera `/precios`.

#### Scenario: Docente redacta condiciones extensas en una promoción
- **WHEN** el Administrador escribe una descripción y condiciones de múltiples líneas en `/admin/precios`
- **THEN** puede visualizar el texto completo cómodamente sin truncamiento y la cartelera `/precios` respeta los saltos de línea
