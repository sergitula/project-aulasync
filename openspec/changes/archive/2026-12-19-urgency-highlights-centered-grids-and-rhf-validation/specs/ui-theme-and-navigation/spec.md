# Spec Delta: ui-theme-and-navigation

## ADDED Requirements

### Requirement: Centrado de tarjetas en grillas incompletas
Las grillas de tarjetas de navegación en `/admin` y la cartelera de tarifas en `/precios` SHALL centrar las filas finales cuando contengan menos de 3 elementos en escritorio.

#### Scenario: Grilla de 7 accesos rápidos en /admin
- **WHEN** se renderizan las 7 tarjetas de acceso rápido en `/admin` en escritorio
- **THEN** las 2 filas completas muestran 3 tarjetas cada una y la última tarjeta aparece centrada horizontalmente.

### Requirement: Validación inline campo por campo con react-hook-form
Todos los formularios principales de creación y edición SHALL validar cada campo en cliente con `react-hook-form` (`noValidate`), resaltando el input inválido en rojo y mostrando el mensaje de error específico debajo del campo.

#### Scenario: Usuario ingresa un dato inválido en un formulario
- **WHEN** un usuario deja vacío un campo requerido o ingresa un formato inválido (correo mal formado, monto <= 0, WhatsApp demasiado corto, hora de fin <= hora de inicio)
- **THEN** el campo se marca con borde rojo y aparece una advertencia clara en rojo directamente debajo de ese input antes de enviar al servidor.
