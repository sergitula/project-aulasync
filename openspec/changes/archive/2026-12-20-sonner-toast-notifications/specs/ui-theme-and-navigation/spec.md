# Spec Delta: ui-theme-and-navigation

## ADDED Requirements

### Requirement: Notificaciones transitorias globales con Sonner
Todas las acciones de creación, edición, eliminación, notificación y cambio de estado SHALL informar su resultado mediante toasts de `sonner` desde una única instancia `<Toaster />` montada en `src/app/layout.tsx`, respetando el tema oscuro/claro activo y evitando párrafos inline que empujen el layout.

#### Scenario: Resultado de acción mostrado como toast de Sonner
- **WHEN** el docente o alumno ejecuta una acción (por ejemplo, revertir una clase, marcar dictada, registrar un pago, actualizar perfil o enviar un recordatorio)
- **THEN** el feedback aparece como un toast breve (`toast.success` o `toast.error`) con botón de cierre sin insertar párrafos inline dentro de la tarjeta o fila.
