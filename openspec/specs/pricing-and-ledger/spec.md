# pricing-and-ledger Specification

## Purpose

TBD - created by archiving change admin-alerts-contrast-and-teacher-contact-card. Update Purpose after archive.

## Requirements

### Requirement: Tarjeta de contacto del docente con acceso directo a WhatsApp en Precios
La página pública `/precios` SHALL mostrar junto a la sección "Materias que dictamos" una tarjeta compacta con el nombre público del docente (por defecto `Franco Tula`), su teléfono y un botón directo a WhatsApp cuando el número esté configurado en `app_settings`.

#### Scenario: Invitado o alumno consulta datos del docente en /precios
- **WHEN** un visitante abre `/precios`
- **THEN** visualiza en una columna compacta junto a "Materias que dictamos" el nombre del docente, su teléfono (si fue cargado) y un enlace directo a `https://wa.me/<digitos>` con mensaje prearmado, sin exponer datos de cuentas administradoras de prueba.

#### Scenario: Docente edita sus datos de contacto desde /admin/precios
- **WHEN** un administrador abre el botón desplegable "Contacto del docente" en `/admin/precios`, actualiza el nombre o WhatsApp y guarda
- **THEN** los cambios se persisten en `app_settings` y se reflejan de inmediato en `/precios`.
