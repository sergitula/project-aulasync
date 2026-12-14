# Spec Delta: student-ledger

## MODIFIED Requirements

### Requirement: Registro de pagos flexibles y gestión docente del Libro Mayor
El sistema SHALL permitir al Administrador consultar en `/admin/cuenta-corriente` el saldo actual de todos los alumnos (y cualquier otro perfil que posea movimientos registrados en `ledger_entries`), visualizar un panel de ganancias del período con reseteo seguro mediante fecha de corte (`earnings_reset_at`) sin alterar el saldo ni el historial de los alumnos, registrar abonos flexibles y eliminar un movimiento erróneo si fuera necesario.

#### Scenario: Docente registra un pago parcial o adelantado
- **WHEN** el Administrador registra un pago con alumno, fecha, monto positivo y nota aclaratoria
- **THEN** se inserta un movimiento `entry_type = 'payment'` en `public.ledger_entries` y el saldo del alumno se recalcula inmediatamente (mostrando saldo pendiente o saldo a favor si los pagos superan a los cargos)

#### Scenario: Docente resetea el contador de ganancias de un nuevo período
- **WHEN** el Administrador confirma "Resetear ganancias" en `/admin/cuenta-corriente`
- **THEN** el sistema actualiza `app_settings.earnings_reset_at = now()`, reinicia a `$0` el resumen de ganancias cobradas y facturadas del período actual y conserva intactos todos los movimientos y saldos de los alumnos

#### Scenario: Perfil administrador con movimientos de prueba visible en el Libro Mayor
- **WHEN** existen movimientos en `ledger_entries` asociados a un perfil con rol `admin`
- **THEN** ese perfil aparece en `/admin/cuenta-corriente` identificado con etiqueta `Admin` para que el docente pueda revisar o anular dichos movimientos sin inconsistencias
