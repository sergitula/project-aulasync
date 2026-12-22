## ADDED Requirements

### Requirement: Equilibrio visual de tarjeta única en `/precios`
Cuando exista exactamente una tarifa activa publicada en `/precios`, el sistema MUST presentar la información descriptiva y condiciones en la columna izquierda y el precio junto al botón `Reservar turno` en un panel destacado separado a la derecha, manteniendo intacta la grilla cuando existan 2 o más tarifas.

#### Scenario: Cartelera con una única tarifa activa
- **WHEN** un visitante o alumno abre `/precios` y hay exactamente 1 ítem activo
- **THEN** visualiza tipo, título, descripción y condiciones a la izquierda, y el precio destacado con el botón `Reservar turno` separado en un sub-panel a la derecha.
