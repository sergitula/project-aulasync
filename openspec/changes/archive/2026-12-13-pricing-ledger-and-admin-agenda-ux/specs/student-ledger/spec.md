# Spec: student-ledger

## Purpose

Definir la cuenta corriente por movimientos (Libro Mayor) donde únicamente las clases marcadas como "Dictada" generan cargos con importe sugerido editable, se admiten pagos flexibles y el alumno consulta su historial y saldo con total transparencia.

## ADDED Requirements

### Requirement: Cargos únicamente por clases marcadas como Dictada
El sistema SHALL garantizar que reservar un turno no genere deuda y SHALL permitir al Administrador marcar una sesión (`session_group_id`) como **"Dictada"** (generando un único cargo en `ledger_entries` con la tarifa base vigente proporcional a la duración como valor precargado y libremente editable, sin etiquetas públicas de descuentos particulares) o como **"No dictada"** (sin generar ningún cargo).

#### Scenario: Docente marca una sesión de 1 h 30 como Dictada editando el monto
- **WHEN** el Administrador selecciona "Marcar Dictada" sobre una sesión de 1 h 30, recibe el importe sugerido proporcional a la tarifa base, lo edita libremente y confirma
- **THEN** todos los bloques de esa sesión pasan a estado `taught` y se inserta exactamente un movimiento `entry_type = 'charge'` en `public.ledger_entries` por el importe confirmado

#### Scenario: Docente marca una sesión como No dictada
- **WHEN** el Administrador marca una sesión como "No dictada"
- **THEN** todos los bloques de esa sesión pasan a estado `not_taught` y no se genera ningún movimiento en `public.ledger_entries`

### Requirement: Registro de pagos flexibles y gestión docente del Libro Mayor
El sistema SHALL permitir al Administrador consultar en `/admin/cuenta-corriente` el saldo actual de cada alumno (pendiente a pagar, al día o saldo a favor), registrar abonos por cualquier monto (señas, pagos parciales, totales o adelantados) con fecha y nota aclaratoria, y eliminar un movimiento erróneo si fuera necesario.

#### Scenario: Docente registra un pago parcial o adelantado
- **WHEN** el Administrador registra un pago con alumno, fecha, monto positivo y nota aclaratoria
- **THEN** se inserta un movimiento `entry_type = 'payment'` en `public.ledger_entries` y el saldo del alumno se recalcula inmediatamente (mostrando saldo pendiente o saldo a favor si los pagos superan a los cargos)

### Requirement: Vista transparente de cuenta corriente para el alumno
El sistema SHALL ofrecer al alumno autenticado una vista `/mi-cuenta` donde consulte su saldo actual (pendiente a pagar, al día o saldo a favor), el detalle de sus clases dictadas y el historial cronológico de pagos realizados, estrictamente aislado a sus propios movimientos.

#### Scenario: Alumno consulta su cuenta corriente
- **WHEN** un alumno autenticado abre `/mi-cuenta`
- **THEN** visualiza su resumen de saldo actual y la cronología de cargos por clases dictadas y abonos realizados, sin acceso a datos de otros alumnos
