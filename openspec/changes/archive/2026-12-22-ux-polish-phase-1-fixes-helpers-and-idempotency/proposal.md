# Cambio #35 — Fase 1: Helpers globales, blindaje anti-duplicados en correos y corrección de bugs visuales críticos

## Por qué
Tras la auditoría UX/UI contrastada contra el código real, existen bugs visuales concretos, contradicciones de estado, duplicación de configuración y una ventana de carrera en envíos concurrentes de correos que conviene resolver primero antes de pasar al pulido de layouts de Fases 2 y 3.

## Qué cambia
1. **Helpers globales (`src/lib/format-utils.ts` y `src/lib/format-currency.ts`)**: `pluralize`, `formatArPhone`, `formatDateTime24h`, `formatDateTimeFull24h`, `formatIsoDateShort` (`DD/MM/YYYY`) y formato compacto ARS (`$8.000`, `tabular-nums`) con tests unitarios.
2. **Blindaje atómico anti-duplicados en correos**: reclamo condicional (`UPDATE ... WHERE *_sent_at IS NULL RETURNING id`) antes de enviar por SMTP/Resend en `send-pending-confirmations.ts` y `teacher-notifications.ts` (revirtiendo a `null` si el envío falla), sin modificar rutas API.
3. **Tablas de `/horarios` y `Agenda`**: borde derecho en columna `sticky` de horarios, separador visual entre *Mañana* y *Tarde*, botones `< Semana anterior | Semana siguiente >`, micro-leyenda para `—` (sin franja), y ocultamiento del badge erróneo `Requiere alta docente` en `/horarios` cuando `isAdmin` es `true`.
4. **Alumnos**: buscador ampliado (`sm:w-80`) sin truncar placeholder y botón `Vincular tutor` limpio dentro de la paleta del sistema (eliminando `Padre/Tutor de...` violeta).
5. **Reportes Excel**: eliminar backticks literales `` `.xlsx` `` en subtítulo y alinear los 3 botones de descarga en 1 sola línea (`mt-auto`).
6. **Configuración y Cuenta Corriente**:
   - Subir el indicador vivo del servicio automático a la cabecera global de `/admin/configuracion` explicando el estado real por canal en su tooltip (eliminando la contradicción junto a `● Modo Manual`).
   - Dejar `Antelación de aviso` solo en *Notificaciones a alumnos* (con atajos `15 min | 30 min | 1 hora | 2 horas`), ocultar el campo `1` en modo `Estricta` de *Configuración global* y cambiar `Moneda` a `select` (`ARS`, `USD`).
   - Horarios 24 h en Cuenta Corriente e Historial (sin segundos en línea principal, exacto en tooltip).

## Impacto
- **Base de datos**: Ninguno (0 migraciones).
- **Rama Git**: Exclusivamente `main` (sin tocar `production`).
