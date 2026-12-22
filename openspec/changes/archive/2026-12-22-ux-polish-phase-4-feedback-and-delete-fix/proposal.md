## Why
Tras la revisión en vivo de las Fases 1–3 sobre `main`, se detectaron 3 errores reales (pie gris brillante y separador Mañana/Tarde invisible en las tablas, botones con `hover:bg-red-50` tornándose blancos en modo oscuro, y error `"Intentá nuevamente"` cuando un alumno eliminado previamente vuelve a registrarse con Google porque su cuenta seguía en `auth.users` sin fila en `profiles`) junto con ajustes de simetría, agrupación y claridad en Agenda, Precios, Alumnos, Materias, Reportes Excel y Configuración.

## What Changes
- **CSS oscuro y tablas (`globals.css`, `/horarios`, `/admin/horarios`)**:
  - Agregar overrides de modo oscuro para `bg-slate-50/60` y todos los `:hover` semánticos (`hover:bg-red-50`, `hover:bg-amber-50`, `hover:bg-emerald-50`, `hover:bg-teal-50`, `hover:bg-blue-50`) para evitar destellos claros.
  - Migrar tablas semanales a `border-separate border-spacing-0` con columna `Horario` legible en modo oscuro, y reemplazar la línea invisible por una fila separadora `Turno tarde` visible únicamente cuando está seleccionado `Todos los turnos` y hay franjas de ambos turnos.
- **Corrección de eliminación y re-registro de alumnos (`admin/alumnos`, `onboarding`)**:
  - Renombrar visualmente `Dar de baja` → `Archivar` para diferenciarlo claramente de `Eliminar`.
  - En `deleteStudentByAdmin`: eliminar también el usuario de `auth.users` vía `createServiceRoleClient()` cuando el alumno tenía cuenta vinculada a Google (`auth_user_id`).
  - En `completeOnboarding`: si el usuario autenticado no tiene fila en `profiles` (doble blindaje ante cuentas previamente borradas), crear automáticamente su perfil con `can_book = false` en lugar de fallar con `UPDATE`.
- **Consistencia de pestañas segmentadas y botones centrados**:
  - Reutilizar la cápsula segmentada de `Configuración` en `Agenda` (`Agenda de turnos | Plantilla semanal`), `/horarios` (`Todos los turnos | Turno mañana | Turno tarde`), `Alumnos` (`Todos | Activos | Pendientes | +30 días | Archivados`) y `Reportes` (`Todo el historial | Este mes | Últimos 30 días`).
  - En `Agenda`: línea divisoria entre pestañas y herramientas; centrar `+ Agregar franja` y `Acciones por rango`; sacar `1. Definí el rango` fuera del recuadro en `Acciones por rango` con divisor entre Fechas y Horarios; dejar botón `Eliminar` de turno siempre en rojo semántico.
  - En `Precios`: centrar `+ Nueva tarifa` y `Contacto del docente`, y mostrar `Cartelera actual` en grilla de 2 columnas (`md:grid-cols-2`) para eliminar el espacio vacío derecho.
  - En `Materias`: reemplazar el formulario siempre abierto por un botón centrado `+ Agregar materia` que despliega el formulario inline con `Cancelar`.
  - En `Reportes Excel` (Opción B): convertir las 3 tarjetas en opciones seleccionables (por defecto *Reporte Integral*) con un único botón primario centrado debajo para descargar el reporte elegido.
  - En `Configuración`: ocultar `Antelación de aviso` cuando *Alumnos* está en modo Manual; unificar el guardado de modalidad + avisos por acciones manuales en un único botón `Guardar cambios`; dividir `Envío manual de recordatorios` en 2 columnas con divisor vertical; en *Docente* centrar el correo arriba, ubicar `Antelación del recordatorio` a la derecha de los 2 switches (`lg:grid-cols-12`) y separar `Envío de prueba` en su propia tarjeta debajo; en *Global* usar 2 columnas llenas en modo `Estricta` y 3 en `Mixta`; acortar todos los botones de guardado a `Guardar cambios`.
- Todo el trabajo se aplica exclusivamente sobre la rama `main` sin tocar `production`.
