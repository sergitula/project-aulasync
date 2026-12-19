# Spec Delta: admin-dashboard

## ADDED Requirements

### Requirement: Semáforo de urgencia y filtro Solo hoy por defecto en Próximas clases
El bloque "Próximas clases" en `/admin` SHALL mostrar por defecto únicamente las clases de hoy (`Solo hoy`), permitiendo alternar a `Todas`, y resaltar visualmente cada clase según urgencia (`HOY · URGENTE` en rojo/coral para clases de hoy sin confirmar o a menos de 2 horas, `HOY` en ámbar para el resto de hoy, y neutro/celeste para días posteriores).

#### Scenario: Docente abre /admin con clases de hoy y de mañana
- **WHEN** el docente ingresa a `/admin`
- **THEN** el filtro `Solo hoy` está activo por defecto, las clases urgentes de hoy muestran borde y badge rojo `HOY · URGENTE`, y al cambiar a `Todas` se muestran también las de días futuros con color diferenciador.
