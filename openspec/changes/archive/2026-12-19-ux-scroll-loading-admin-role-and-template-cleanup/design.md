# Design: ux-scroll-loading-admin-role-and-template-cleanup

- `src/components/page-loading-state.tsx`: componente presentacional compatible con Server y Client Components que recibe `icon` (tipo `calendar` | `pricing` | `classes` | `wallet` | `profile` | `dashboard` | `students` | `subjects` | `reports`) y `message: string`, renderizando un ícono `h-9 w-9` dentro de un contenedor circular con anillo giratorio suave y texto legible en Dark y Light Mode.
- Agregar `loading.tsx` y actualizar `<Suspense fallback>` en las 12 rutas principales.
- `src/components/app-navbar-client.tsx`: renderizar `Mis clases` y `Mi cuenta` únicamente cuando `role === "student"`.
- `src/app/horarios/page.tsx` y `schedule-grid-client.tsx`: pasar `isAdmin={role === "admin"}`; cuando `isAdmin` es `true`, deshabilitar selección de reserva propia y mostrar banner informativo con link a `/admin/horarios`; agregar `bookingPanelRef` + `useEffect([activeSlotId])` para `scrollIntoView({ behavior: "smooth", block: "start" })`.
- `src/app/admin/horarios/actions.ts` y `schedule-admin-client.tsx`: agregar `clearAllTemplatesByAdmin`, botón con `ConfirmModal` en Plantilla semanal, `min={rangeDateFrom}` + auto-clamp en `rangeDateTo`, y validación `dateTo < dateFrom` en servidor.
