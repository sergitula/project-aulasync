## ADDED Requirements

### Requirement: Visibilidad de duración de sesión, monto cobrado y tarifas rápidas en Agenda
El sistema SHALL mostrar en cada fila de reserva dentro de `/admin/horarios` el rango horario completo y la duración de su sesión, SHALL mostrar el monto efectivamente cargado en Cuenta Corriente dentro del badge de clases dictadas (`Dictada · $ X`), y SHALL ofrecer en el formulario de **Marcar Dictada** la tarifa base proporcional precargada junto con atajos de las tarifas activas vigentes.

#### Scenario: Docente revisa una clase marcada como Dictada en Agenda
- **WHEN** el Administrador visualiza una franja con una reserva marcada como `Dictada` en `/admin/horarios`
- **THEN** ve el rango horario y duración de la sesión y el badge muestra el monto exacto cobrado (por ejemplo `Dictada · $ 8.000`)
