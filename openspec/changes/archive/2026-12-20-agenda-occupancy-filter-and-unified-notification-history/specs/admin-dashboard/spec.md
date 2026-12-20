# Spec Delta: admin-dashboard

## ADDED Requirements

### Requirement: Pestaña dedicada Historial de notificaciones con filtros en /admin/configuracion
El apartado `/admin/configuracion` SHALL incluir una pestaña `Historial de notificaciones` a la derecha de `Configuración global` que unifique los correos enviados a alumnos y al docente, con filtros por destinatario, tipo de aviso, estado y buscador.

#### Scenario: Docente filtra el historial unificado de notificaciones
- **WHEN** el docente abre la pestaña "Historial de notificaciones" y filtra por destinatario "Docente" o "Alumnos", tipo o estado
- **THEN** se muestran únicamente los registros coincidentes con su etiqueta de destinatario y tipo de aviso.
