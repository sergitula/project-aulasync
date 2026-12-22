# Cambio #36 — Fase 2: Pulido UX/UI en `/horarios`, `/precios`, `Agenda` y `Alumnos`

## Qué cambia
1. **`/horarios`**: banner de confirmación compacto en 1 línea desplegable (`Ver detalles`), chips de filtro rápido por día en Vista Lista y grilla compacta 2 columnas separada en *Mañana* y *Tarde*.
2. **`/precios`**: layout horizontal de 2 columnas cuando hay 1 sola tarifa activa, teléfono formateado (`formatArPhone`) y materias como badges informativos suaves.
3. **`Agenda`**: título `Agenda y plantilla semanal`, `<CountBadge />` en pestañas y filtros, micro-labels `Turno:` / `Estado:` / `Vista:`, botones limpios `+ Agregar franja` y `Acciones por rango`, rediseño de `Acciones por rango` en Paso 1 (rango con fechas `DD/MM/YYYY`) + Paso 2 (3 pestañas: `Bloquear` ámbar, `Cambiar cupo` primario, `Eliminar vacíos` rojo), y color ámbar semántico en `Bloquear`.
4. **`Alumnos`**: filtro `Todos` primero con `<CountBadge />`, limpieza de badges repetidos, WhatsApp formateado con link directo `wa.me`, tooltips en `Dar de baja` vs `Eliminar`, y formulario *Alta manual* limpio con `*`, badge `Solo docente` y botón `Cancelar`.

## Impacto
- **Base de datos**: Ninguno.
- **Rama Git**: Solo `main`.
