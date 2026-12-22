## ADDED Requirements

### Requirement: Estado real del servicio automático con tooltip y limpieza UX en `/admin/configuracion`
La pantalla `/admin/configuracion` SHALL mostrar el estado en tiempo real del servicio automático basado en `app_settings.last_cron_run_at` con un tooltip explicativo en lenguaje simple, deshabilitar campos de antelación cuando no apliquen (Modo Manual o recordatorio docente desactivado) y presentar etiquetas limpias sin paréntesis técnicos redundantes.

#### Scenario: Consulta del estado del servicio automático y cambio a Modo Manual
- **WHEN** el docente ingresa a `/admin/configuracion`
- **THEN** visualiza en la cabecera la píldora de modo (`Automático` en esmeralda o `Manual` en ámbar) junto a la píldora de estado real del servicio automático (`Activo`, `Sin chequeo reciente` o `Pendiente`) con tooltip explicativo al pasar el cursor o tocar
- **AND** al seleccionar modalidad `Manual`, el campo de antelación de alumnos se deshabilita con explicación clara y no bloquea el guardado.
