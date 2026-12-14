# Spec Delta: pricing-catalog

## MODIFIED Requirements

### Requirement: Cartelera pública de precios y promociones
El sistema SHALL mostrar en `/precios` el listado de materias activas que dicta el docente (`public.subjects`), todas las tarifas por clase, packs y promociones activas (`is_active = true`) ordenadas por `sort_order`, y un resumen de modalidad de trabajo, accesibles tanto para Invitados sin sesión como para Alumnos autenticados.

#### Scenario: Invitado consulta la cartelera de precios
- **WHEN** un visitante sin sesión abre `/precios`
- **THEN** visualiza las materias activas dictadas, los ítems activos con sus tarifas y condiciones y la modalidad de clases sin requerir inicio de sesión
