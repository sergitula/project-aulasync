# Design: Notas docentes y Reporte Integral Excel de 3 hojas

## Decisiones Técnicas
1. **Base de datos**:
   - `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS teacher_notes text;`
   - No se expone `teacher_notes` en `/perfil`, `/onboarding`, ni en `get_public_schedule_availability`; solo se consulta en `/admin/alumnos` y `/api/admin/reportes/integral`.
   - Se genera `supabase/prod-patch-change-14.sql` con el `ALTER TABLE` idempotente para aplicar en producción.
2. **Reporte Integral (`GET /api/admin/reportes/integral`)**:
   - Utiliza `exceljs` con estilos consistentes con la planilla del docente (encabezado azul marino `#1B365D`, subencabezados `#2C5282`, filas alternadas `#F7FAFC`, totales y resaltados semánticos).
   - **Hoja 1 (`Agenda Semanal`)**: toma la semana Lunes–Sábado que contiene la fecha `from`, construye las filas horarias de 30 min existentes (o el estándar `08:00`–`22:00` con separador de pausa mediodía), completa las celdas con `Clase: [Alumno]` (confirmada/dictada), `Pendiente: [Alumno]` (booked), `Bloqueado` o `Disponible`, y usa fórmulas `=COUNTIF(C5:C..., "Clase*")*0.5`, `=COUNTIF(..., "Pendiente*")*0.5` y `=COUNTIF(..., "Disponible")*0.5`.
   - **Hoja 2 (`Alumnos y Pagos`)**: consolida todos los alumnos activos (y cualquiera con movimientos en el rango), sumando horas dictadas (`status = 'taught'`), materias únicas, modalidad predominante, total cargos, total pagos, fórmula `=E-F` para saldo pendiente, fórmula `=IF(...)` para estado de pago (`Sin Clases`, `Pagado`, `Parcial`, `Pendiente`, `A favor`) y último tema visto + `teacher_notes`.
   - **Hoja 3 (`Panel Resumen`)**: indicadores vinculados mediante fórmulas a `'Agenda Semanal'` y `'Alumnos y Pagos'`, más tabla Lunes–Sábado de horas confirmadas vs disponibles.
