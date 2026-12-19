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

### Requirement: Pagos adelantados (saldo a favor) y registro de deudas previas
El panel `/admin/cuenta-corriente` SHALL permitir distinguir pagos adelantados/señas que generan saldo a favor descontable automáticamente, así como registrar cargos manuales por deudas previas al alta en la plataforma.

#### Scenario: Registro de deuda previa (cargo manual)
- **WHEN** el docente abre "Registrar deuda previa / cargo manual", selecciona un alumno, ingresa monto, fecha y motivo y guarda
- **THEN** se inserta un movimiento `charge` sin `booking_id` en `ledger_entries` que se suma de inmediato al saldo pendiente del alumno en `/admin/cuenta-corriente`, `/mi-cuenta`, `/admin` y los reportes Excel.

#### Scenario: Registro de pago adelantado y destaque de saldo a favor
- **WHEN** el docente registra un pago seleccionando tipo "Pago adelantado / Seña" que deja saldo negativo (a favor)
- **THEN** el movimiento queda etiquetado como pago adelantado y tanto `/admin/cuenta-corriente` como `/mi-cuenta` destacan claramente el crédito a favor disponible.
