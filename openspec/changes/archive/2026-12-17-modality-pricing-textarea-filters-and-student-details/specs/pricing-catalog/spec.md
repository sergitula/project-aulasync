## ADDED Requirements

### Requirement: Campos de texto multilínea amplios para descripciones y condiciones de tarifas
El sistema SHALL proveer controles `<textarea>` amplios y redimensionables para **Descripción** y **Condiciones** al crear o editar tarifas en `/admin/precios`, preservando saltos de línea al mostrarse en la cartelera `/precios`.

#### Scenario: Docente redacta condiciones extensas en una promoción
- **WHEN** el Administrador escribe una descripción y condiciones de múltiples líneas en `/admin/precios`
- **THEN** puede visualizar el texto completo cómodamente sin truncamiento y la cartelera `/precios` respeta los saltos de línea
