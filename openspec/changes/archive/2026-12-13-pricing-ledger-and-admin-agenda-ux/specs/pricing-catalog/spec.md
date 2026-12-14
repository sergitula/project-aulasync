# Spec: pricing-catalog

## Purpose

Definir la cartelera pública de precios, packs y promociones accesible para Invitados y Alumnos, junto con su administración docente y la designación de la tarifa base sugerida por hora.

## ADDED Requirements

### Requirement: Cartelera pública de precios y promociones
El sistema SHALL mostrar en `/precios` todas las tarifas por clase, packs y promociones activas (`is_active = true`) ordenadas por `sort_order`, accesibles tanto para Invitados sin sesión como para Alumnos autenticados, mostrando título, tipo, importe en la moneda configurada, descripción y condiciones.

#### Scenario: Invitado consulta la cartelera de precios
- **WHEN** un visitante sin sesión abre `/precios`
- **THEN** visualiza únicamente los ítems activos con sus tarifas y condiciones sin requerir inicio de sesión

### Requirement: Administración docente de precios y tarifa base sugerida
El sistema SHALL permitir al Administrador crear, editar, reordenar, activar/desactivar ítems en `public.pricing_items` desde `/admin/precios`, así como designar un único ítem como tarifa base sugerida por hora (`is_default_base_rate = true`) para precargar el monto al marcar clases dictadas.

#### Scenario: Docente marca una tarifa como base por hora
- **WHEN** el Administrador designa una tarifa de clase individual como tarifa base sugerida
- **THEN** el sistema marca `is_default_base_rate = true` en ese ítem y desmarca automáticamente cualquier tarifa base anterior
