# Spec Delta: pricing-and-ledger

## ADDED Requirements

### Requirement: Pagos adelantados (saldo a favor) y registro de deudas previas
El panel `/admin/cuenta-corriente` SHALL permitir distinguir pagos adelantados/señas que generan saldo a favor descontable automáticamente, así como registrar cargos manuales por deudas previas al alta en la plataforma.

#### Scenario: Registro de deuda previa (cargo manual)
- **WHEN** el docente abre "Registrar deuda previa / cargo manual", selecciona un alumno, ingresa monto, fecha y motivo y guarda
- **THEN** se inserta un movimiento `charge` sin `booking_id` en `ledger_entries` que se suma de inmediato al saldo pendiente del alumno en `/admin/cuenta-corriente`, `/mi-cuenta`, `/admin` y los reportes Excel.

#### Scenario: Registro de pago adelantado y destaque de saldo a favor
- **WHEN** el docente registra un pago seleccionando tipo "Pago adelantado / Seña" que deja saldo negativo (a favor)
- **THEN** el movimiento queda etiquetado como pago adelantado y tanto `/admin/cuenta-corriente` como `/mi-cuenta` destacan claramente el crédito a favor disponible.
