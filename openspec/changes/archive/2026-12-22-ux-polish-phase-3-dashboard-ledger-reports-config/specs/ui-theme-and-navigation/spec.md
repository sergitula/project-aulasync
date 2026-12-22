## ADDED Requirements

### Requirement: Consistencia visual y copy limpio en pantallas administrativas de gestión (Fase 3)
El sistema MUST mantener una jerarquía uniforme de botones, badges numéricos sin paréntesis, pluralización correcta en español rioplatense y formatos `es-AR` (`DD/MM/YYYY`, 24 h y montos con `tabular-nums`) en `Resumen`, `Cuenta corriente`, `Precios`, `Materias`, `Reportes Excel` y `Configuración`, sin remover ninguna funcionalidad existente.

#### Scenario: Resumen balanceado y sin plurales con paréntesis
- **WHEN** el docente ingresa a `/admin`
- **THEN** visualiza la modalidad global como chip compacto con tooltip, KPIs y alertas pluralizados correctamente, `CountBadge` en `Solo hoy` / `Todas`, y los 7 accesos rápidos organizados en una grilla 3×2 con `Configuración y notificaciones` como barra horizontal debajo.

#### Scenario: Cuenta corriente clara y jerarquía de acciones consistente
- **WHEN** el docente opera en `/admin/cuenta-corriente`
- **THEN** visualiza el alcance del período en la cabecera de Ganancias, KPIs sin paréntesis (`Ganancias cobradas`, `Facturado en clases`, `Pendiente a cobrar` con subtítulo `Saldo total global`), botones cortos (`+ Registrar pago` primario y `+ Registrar cargo` secundario), y movimientos con hora 24 h, ícono direccional y `Anular` en estilo ghost.

#### Scenario: Precios, Materias, Reportes Excel y Configuración uniformes
- **WHEN** el docente navega por `/admin/precios`, `/admin/materias`, `/admin/reportes` y `/admin/configuracion`
- **THEN** visualiza `CountBadge` en contadores de secciones y pestañas, estado explícito `Visible` / `Oculta` en tarifas, tooltip ámbar informativo al desactivar materias, tarjetas de reportes con 3 bullets escaneables y fechas en `DD/MM/YYYY`, y sub-pestañas limpias en Configuración con envío manual separado e ícono de papelera en `Limpiar historial`.
