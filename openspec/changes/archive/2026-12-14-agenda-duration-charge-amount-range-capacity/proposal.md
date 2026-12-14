# Change: Rango/duración y precio en Agenda, cupo por rango y diagnóstico de tarifa base

## Why
1. **Trazabilidad entre Agenda y Cuenta Corriente (`/admin/horarios`)**: Las filas de reservas no muestran el rango horario completo ni la duración de la sesión, y las clases ya marcadas solo dicen `Dictada $` sin indicar el monto efectivamente cobrado.
2. **Cambio de cupo por rango**: Cambiar la modalidad (`Estricta` / `Mixta`) franja por franja de 30 minutos resulta lento cuando se desea abrir toda una mañana, tarde o semana en modalidad mixta.
3. **Tarifa base sugerida en "Marcar Dictada"**: En `/admin/precios` ninguna tarifa figuraba marcada como `is_default_base_rate = true` y la acción `setDefaultBaseRateAction` no reportaba errores ni permitía elegir rápidamente otras tarifas activas al marcar una clase como dictada.

## What Changes
- **Agenda docente (`/admin/horarios`)**:
  - Traer el monto cobrado desde `ledger_entries` para cada `session_group_id` y mostrarlo en el badge verde: **`Dictada · $ X`**.
  - Mostrar en cada fila de reserva (activas, `Dictada` y `No dictada`) el **rango horario completo y duración** de su sesión (ej. `08:30–10:00 · 1 h 30 min`).
  - Agregar en la tarjeta **"Acciones por rango"** (`Fecha desde`, `Fecha hasta`, `Desde hora`, `Hasta hora`) la acción **"Aplicar cupo al rango"** (`Heredar global`, `Estricta` o `Mixta` con cupo máximo) respaldada por la Server Action `updateSlotsCapacityRangeByAdmin`.
  - En **"Marcar Dictada"**, asegurar la precarga proporcional desde la tarifa base activa y mostrar accesos rápidos con las tarifas vigentes (por ejemplo, Clase Personalizada o Clase Compartida) para seleccionar o ajustar el monto en 1 clic.
- **Precios (`/admin/precios`)**:
  - Verificar permisos/estado de `is_default_base_rate` (marcando `Clase Personalizada (1 hora)` como base inicial) y asegurar feedback visible al cambiar la tarifa base.
- **Limpieza de datos operativos de prueba en Supabase** (autorizada explícitamente por el usuario):
  - Eliminar `ledger_entries`, `bookings`, `schedule_slots` y `notification_logs` de pruebas previas y reiniciar `app_settings.earnings_reset_at = NULL`, conservando intactos `profiles`, `subjects`, `pricing_items` y `schedule_templates`.

## Impact
- Affected specs: `admin-agenda-ux`, `schedule-management`, `pricing-catalog`.
- Affected code: `src/app/admin/horarios/page.tsx`, `src/app/admin/horarios/actions.ts`, `src/app/admin/horarios/schedule-admin-client.tsx`.
