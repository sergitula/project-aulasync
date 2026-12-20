# Cambio #29 — Corrección de Toasts en modales que desmontan filas, posición `bottom-right` y validación RHF en Configuración Global

## Por qué
1. En acciones confirmadas desde modales que eliminan o mueven una fila al completarse (`Marcar Dictada`, `No dictada`, `Quitar del turno`, `Eliminar turno con alumnos`, `Eliminar alumno`), el componente hijo se desmontaba en la misma transición de Next.js antes de que el `useEffect` de `useActionToast` disparara Sonner.
2. Varias acciones directas (`Eliminar turno vacío`, `Desbloquear turno`, `Anular movimiento`, `Resetear ganancias`, `Eliminar tarifa`, `Limpiar historial`, `Vaciar plantilla`, etc.) no disparaban toast al finalizar.
3. El usuario solicitó ubicar los toasts lejos de la barra de navegación superior (`position="bottom-right"`).
4. En `/admin/configuracion` (pestaña *Configuración global*), el formulario usaba validación HTML5 nativa (`min={2}`) que mostraba un tooltip del navegador impidiendo guardar con `1` incluso estando en modalidad `Estricta`, en lugar de usar `react-hook-form` + `<FieldError />`.

## Qué cambia
1. **Wrapper `withActionToast` y helper `showActionResultToast`** en `src/lib/use-action-toast.ts` para disparar Sonner en el instante en que resuelve la Server Action (independiente del desmontaje de la fila o del modal).
2. **Posición `bottom-right`** en `src/components/app-toaster.tsx` (esquina inferior derecha en escritorio, inferior centrada en móvil, siempre lejos del navbar).
3. **Cobertura completa de toasts en modales y acciones directas** en Agenda, Cuenta Corriente, Alumnos, Precios, Materias y Configuración.
4. **React Hook Form + `<FieldError />` en Configuración (`/admin/configuracion`)**:
   - Pestaña *Configuración global*: `noValidate` + validación por campo en rojo (`<FieldError />`), deshabilitando y omitiendo la restricción de mínimo 2 en `Cupo mixto por defecto` cuando `Modalidad global` es `Estricta` (cupo fijo 1 / mismo grupo), y validando `2–20` solo cuando se elige `Mixta`.
   - Pestaña *Notificaciones a alumnos*: validación RHF + `<FieldError />` en `Antelación (en minutos)`.

## Impacto
- **Base de datos**: Ninguno (0 migraciones).
- **Ramas Git**: `main` y `production` (solicitado explícitamente por el usuario para verificar en vivo).
