# Design: urgency-highlights-centered-grids-and-rhf-validation

- `src/lib/session-urgency.ts`: función pura `classifyUpcomingSessionUrgency` que clasifica cada sesión futura en `urgent_today` (hoy y `status !== "confirmed"` o faltan <= 120 min), `today` (hoy confirmada con > 120 min), o `upcoming` (días futuros).
- `src/app/admin/upcoming-sessions-panel.tsx`: Client Component con estado `filter: "today" | "all"` inicializado en `"today"`, mostrando conteos `Solo hoy (X)` y `Todas (Y)`.
- `src/lib/validations/forms.ts`: validadores reutilizables (`EMAIL_REGEX`, `validateEmailOptional`, `validateEmailRequired`, `validatePositiveNumber`, `validateNonNegativeNumber`, `validateTimeRange`, `validateShortText`, `validateWhatsappField`, etc.) y componente `<FieldError message={...} />`.
- Formularios con `react-hook-form` (`useForm({ mode: "onBlur", reValidateMode: "onChange" })`) integrados con `useActionState` + `startTransition` para enviar `FormData` solo cuando la validación cliente es exitosa.
