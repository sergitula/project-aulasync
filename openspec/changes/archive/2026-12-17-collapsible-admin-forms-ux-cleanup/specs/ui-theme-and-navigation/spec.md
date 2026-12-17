## ADDED Requirements

### Requirement: Formularios administrativos colapsables para priorizar datos en móvil y escritorio
El sistema SHALL mostrar colapsados por defecto detrás de botones desplegables los formularios de creación extensos en `/admin/alumnos`, `/admin/cuenta-corriente`, `/admin/precios` (cuando existan tarifas), `/admin/horarios` en la pestaña Plantilla semanal (cuando existan bloques) y el selector de fechas personalizadas en `/admin/reportes`, priorizando la visibilidad inmediata de los datos principales.

#### Scenario: Docente accede a /admin/alumnos o /admin/cuenta-corriente desde celular
- **WHEN** el Administrador abre `/admin/alumnos`, `/admin/cuenta-corriente`, `/admin/precios` o `/admin/reportes`
- **THEN** visualiza de inmediato los listados y acciones principales sin recuadros de formularios bloqueando la pantalla, y puede desplegar el formulario correspondiente en un clic
