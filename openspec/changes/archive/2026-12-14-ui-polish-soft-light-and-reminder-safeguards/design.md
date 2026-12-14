# Design: Modo claro suave, resaltado de turnos y salvaguardas en recordatorios

## Decisiones Técnicas
1. **Paleta cálida Modo Claro (`src/app/globals.css`)**:
   - Sobrescribir tokens/clases en `html:not(.dark)` para mapear `bg-[#F8FAFC]` → `#EFECE6`, `bg-white` → `#FAF8F5`, `bg-slate-50` → `#F4F1EB`, `border-slate-200` → `#DDD8CE`, manteniendo intacto el Modo Oscuro `#080B10` / `#11161F`.
2. **Resaltado "Tu turno ×"**:
   - Usar clase dedicada `bg-emerald-600 text-white shadow-xs hover:bg-red-600 dark:bg-[#6EE7B7] dark:text-[#052E22] dark:hover:bg-red-500 dark:hover:text-white` (marcada con `!` o clase específica para no ser suavizada por overrides genéricos de `bg-teal-100`).
3. **Motor de recordatorios (`sendPendingConfirmations`)**:
   - Agregar opción `customLeadMinutes?: number`. Cuando se pasa `customLeadMinutes`, la ventana superior es `now + customLeadMinutes` (en lugar de `settings.confirmation_lead_minutes` o 48 h fijas).
   - En `updateReminderSettingsByAdmin`, aceptar `confirmation_lead_minutes` directamente (manteniendo compatibilidad si llegara `confirmation_lead_hours`).
4. **Confirmación en todos los envíos**:
   - En `BookingRowItem`: botón "Enviar/Reenviar recordatorio" abre `ConfirmModal` mostrando alumno, correo, fecha y horario.
   - En la sección de Notificaciones de `ScheduleAdminClient`: ambos botones ("Enviar según antelación configurada" y "Enviar en rango personalizado") abren `ConfirmModal` indicando los minutos y su traducción en horas.
