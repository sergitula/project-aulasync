# Spec Delta: schedule-and-bookings

## ADDED Requirements

### Requirement: Filtro de turnos con reservas y sin reservas en Agenda docente
La barra de filtros de `/admin/horarios` SHALL incluir un selector `Todos | Con reservas | Sin reservas` que filtre dinámicamente tanto la Vista Lista como la Vista Tabla y actualice el contador visible de la pestaña.

#### Scenario: Docente filtra únicamente turnos con reservas
- **WHEN** el docente selecciona "Con reservas" en `/admin/horarios`
- **THEN** tanto en Vista Lista como en Vista Tabla se muestran únicamente las franjas que contienen reservas, ocultando las franjas vacías.
