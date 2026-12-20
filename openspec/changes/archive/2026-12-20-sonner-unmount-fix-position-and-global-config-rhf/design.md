# Diseño Técnico — Cambio #29

## 1. Solución al desmontaje prematuro (`withActionToast`)
En React 19 + Next.js App Router, cuando una Server Action llamada desde `useActionState` dentro de un componente hijo (`BookingRowItem`, `SlotCard`, `StudentRow`) ejecuta `revalidatePath(...)` y provoca la eliminación de ese componente hijo del árbol RSC, el `useEffect` de `useActionToast(state)` nunca llega a correr.

En `src/lib/use-action-toast.ts` exportamos:
- `showActionResultToast(result, options)`: formatea título + descripción y llama `toast.success` / `toast.error`.
- `withActionToast(action, options)`: envuelve una Server Action `(prevState, formData) => Promise<TState>` para invocar `showActionResultToast` justo al resolverse la promesa (antes del desmontaje del componente hijo), devolviendo el mismo resultado a `useActionState`.

## 2. Posición `bottom-right` en `<AppToaster />`
`<Toaster position="bottom-right" offset={20} mobileOffset={{ bottom: 16, left: 16, right: 16 }} ... />`:
- Lejos del navbar superior tanto en escritorio como en móvil.

## 3. React Hook Form en `/admin/configuracion`
- `globalSettingsForm` con `useForm({ mode: "onBlur", reValidateMode: "onChange" })` y `noValidate`.
- Si `default_capacity_mode === "strict"`, el campo `Cupo mixto por defecto` queda deshabilitado con nota aclaratoria `"En modo Estricto el cupo es 1 (o mismo grupo)"` y su validación se omite; al enviar se manda un entero válido (`Math.min(20, Math.max(1, Number(vals.default_mixed_capacity) || 1))`).
- Si `default_capacity_mode === "mixed"`, se valida entero entre `2` y `20` con `<FieldError />`.
- `remSettingsForm` (Tab 1) también pasa a `useForm` + `noValidate` + `<FieldError />`.
