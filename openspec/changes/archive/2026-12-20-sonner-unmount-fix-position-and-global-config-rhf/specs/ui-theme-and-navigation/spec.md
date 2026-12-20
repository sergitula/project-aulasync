## ADDED Requirements

### Requirement: Disparo garantizado de toasts Sonner en modales y ubicación inferior
Todas las acciones de mutación confirmadas mediante `ConfirmModal` o formularios directos SHALL emitir su toast de Sonner al resolverse la Server Action —incluso si la fila o tarjeta que disparó la acción se desmonta inmediatamente tras `revalidatePath`—, y el contenedor global `<Toaster />` SHALL ubicarse en `bottom-right` para no obstruir la barra de navegación superior.

#### Scenario: Acción destructiva o de cambio de estado desde modal
- **WHEN** el docente confirma *Marcar Dictada*, *No dictada*, *Quitar del turno*, *Eliminar turno*, *Anular movimiento*, *Resetear ganancias*, *Eliminar tarifa*, *Limpiar historial* o *Eliminar alumno*
- **THEN** se muestra inmediatamente un toast Sonner en la zona inferior (`bottom-right`) confirmando el resultado o detallando el error, aunque la fila o modal ya se haya desmontado.

### Requirement: Validación RHF en Configuración global y compatibilidad con modalidad Estricta
El formulario de *Configuración global* y *Recordatorios a alumnos* en `/admin/configuracion` SHALL usar `react-hook-form` con `noValidate` y `<FieldError />` debajo de cada campo, sin tooltips nativos del navegador.

#### Scenario: Guardar configuración global en modalidad Estricta
- **WHEN** el docente selecciona `Modalidad global = Estricta` y el campo `Cupo mixto por defecto` tiene valor `1` (o está deshabilitado por ser modalidad estricta)
- **THEN** el formulario permite guardar sin errores de mínimo 2 y muestra confirmación vía toast Sonner; solo exige rango `2–20` con mensaje rojo inline (`<FieldError />`) cuando la modalidad seleccionada es `Mixta`.
