## ADDED Requirements

### Requirement: Confirmación previa y reversión atómica de clases dictadas o no dictadas
El sistema SHALL solicitar confirmación mediante `ConfirmModal` antes de registrar una clase como `Dictada` (mostrando el monto formateado destacado) o `No dictada`, y SHALL ofrecer una acción **Revertir estado** en `/admin/horarios` que devuelva la sesión a estado `confirmed` eliminando automáticamente el cargo contable asociado en `ledger_entries` cuando correspondía a una clase `Dictada`.

#### Scenario: Docente revierte una clase marcada como Dictada con monto erróneo
- **WHEN** el Administrador presiona "Revertir" sobre una clase previamente marcada como `Dictada` y confirma en el `ConfirmModal`
- **THEN** los bloques de la sesión vuelven a estado `confirmed`, el cargo asociado en `ledger_entries` se elimina automáticamente y el docente puede volver a marcarla con el monto correcto
