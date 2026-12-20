# Design: sonner-toast-notifications

- `src/components/app-toaster.tsx`: Client Component que suscribe a `aulasync.theme` (`useSyncExternalStore`) y renderiza `<Toaster theme={theme} richColors closeButton position="top-center" duration={4500} />` dentro de `src/app/layout.tsx`.
- `src/lib/use-action-toast.ts`: hook `useActionToast(state, { successTitle, errorTitle })` que recuerda la última referencia del objeto `state` vía `useRef` y emite `toast.success(title, { description })` o `toast.error(title, { description })` en `useEffect` (dividiendo mensajes largos con `. ` en título corto + descripción de 1 línea).
- Se eliminan los `<p>` inline de `*.error` / `*.success` de las tarjetas/filas en todos los componentes cliente migrados, conservando intactos `<FieldError />` (validación por campo), banners persistentes y estados vacíos.
