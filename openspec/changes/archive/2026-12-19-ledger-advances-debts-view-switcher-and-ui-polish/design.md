# Design: ledger-advances-debts-view-switcher-and-ui-polish

- **Vista Docente / Alumno**:
  - `src/lib/auth/view-mode.ts`: helper `getAdminViewAsStudent()` usando `cookies()` (`aulasync_view_as === "student"`).
  - `src/app/auth/actions.ts`: `toggleAdminViewModeAction(formData)` valida sesión y `profile.role === "admin"`, setea o borra la cookie `aulasync_view_as` (`httpOnly: true`, `sameSite: "lax"`, `path: "/"`), y redirige a `/horarios` (al pasar a Alumno) o `/admin` (al volver a Docente).
  - `AppNavbar` lee `getAdminViewAsStudent()` solo cuando el usuario real es `admin` y pasa `canSwitchView` y `viewingAsStudent` a `AppNavbarClient`.
  - `/horarios/page.tsx` respeta `viewingAsStudent` para mostrar la grilla interactiva de alumno cuando el admin activa esa vista.
- **Cuenta corriente**:
  - `recordPaymentByAdmin`: agrega `payment_kind` (`normal` | `advance`), formateando nota con prefijo `Pago adelantado / Seña` cuando aplica.
  - `recordManualChargeByAdmin`: inserta en `ledger_entries` con `entry_type: "charge"`, `booking_id: null`, monto > 0, fecha y motivo obligatorio.
  - UI: botones desplegables en fila (`Registrar pago o abono flexible` y `Registrar deuda previa / cargo manual`), más destaque visual de `Saldo a favor` en `/admin/cuenta-corriente` y `/mi-cuenta`.
- **Agenda y Plantilla**:
  - `min={todayIso}` en `Fecha desde` y en el input fecha de `Agregar franja puntual`.
  - Alinear el bloque "Generar turnos desde la plantilla" y mover `Vaciar plantilla completa` junto a `Agregar jornada a la plantilla`.
