# Design: Paneles desplegables uniformes en el Panel Docente

## Decisiones Técnicas
- Usar un patrón visual consistente en todas las vistas administrativas: botón pill destacado con ícono (`LuPlus` / `LuUserPlus` / `LuCalendarRange`) + `LuChevronDown` rotatorio que alterna el estado `open` del `<section>` del formulario.
- En `/admin/precios` y `Plantilla semanal`, inicializar abierto únicamente cuando la lista está vacía (`items.length === 0` / `templates.length === 0`), y cerrado en uso cotidiano.
- En `/admin/reportes`, mantener siempre visibles los atajos rápidos (`Todo el historial`, `Este mes`, `Últimos 30 días`) y desplegar los inputs `Desde fecha` / `Hasta fecha` solo al presionar `Fechas personalizadas`.
