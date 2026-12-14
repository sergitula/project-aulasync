# Design: Duración y monto en Agenda, cupo por rango y tarifa base

## Decisiones Técnicas
1. **Monto cobrado por sesión en `/admin/horarios/page.tsx`**:
   - Consultar `ledger_entries` (`entry_type = 'charge'`) para los `booking_id` presentes en los `slots` cargados, mapear `booking_id → session_group_id → amount` y pasar `chargeBySession: Record<string, number>` a `ScheduleAdminClient`.
   - También pasar `activePricingItems` (`id, title, price_amount, is_default_base_rate`) a `ScheduleAdminClient` para mostrar botones rápidos de tarifa al marcar `Dictada` (y usar automáticamente la primera `single_class` activa como fallback si ninguna tiene `is_default_base_rate = true`).
2. **Cupo por rango (`updateSlotsCapacityRangeByAdmin`)**:
   - Server Action que valida `from_date`, `to_date`, `start_time`, `end_time`, `capacity_mode` (`""` | `"strict"` | `"mixed"`) y `max_mixed_capacity`, y actualiza `public.schedule_slots` dentro del rango retornando la cantidad de franjas actualizadas.
3. **Limpieza limpia de datos de prueba**:
   - Ejecutar `DELETE FROM public.ledger_entries; DELETE FROM public.bookings; DELETE FROM public.schedule_slots; DELETE FROM public.notification_logs; UPDATE public.app_settings SET earnings_reset_at = NULL WHERE id = 1;` y marcar `Clase Personalizada (1 hora)` con `is_default_base_rate = true`.
