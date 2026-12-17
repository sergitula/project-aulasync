# admin-agenda-ux Specification

## Purpose

Definir las mejoras operativas del panel docente: conteo real de reservas por sesión única, Vista Tabla configurable con información del alumno y envío individual de recordatorio por correo desde el detalle de cada turno.

## Requirements

### Requirement: Conteo de reservas activas por sesión única en el panel docente
El sistema SHALL mostrar en `/admin` la cantidad de sesiones activas únicas (`DISTINCT session_group_id` con estado `booked` o `confirmed`) en lugar de la suma de bloques individuales de 30 minutos.

#### Scenario: Dos sesiones multi-bloque reflejan dos clases activas
- **WHEN** existen dos sesiones activas (por ejemplo, una de 1 hora y otra de 30 minutos = 3 bloques en total)
- **THEN** el indicador del panel docente muestra `2` clases activas

### Requirement: Vista Tabla docente configurable con datos del alumno
El sistema SHALL mostrar en la Vista Tabla de `/admin/horarios` el nombre del alumno inscripto en cada celda ocupada por defecto, y ofrecer controles para activar o desactivar los datos visibles en cada celda (Nombre, Materia, Grupo/Tema, Estado), persistiendo la preferencia en el navegador sin afectar jamás la privacidad de la grilla pública `/horarios`.

#### Scenario: Docente personaliza los datos visibles en la tabla
- **WHEN** el Administrador activa o desactiva opciones como Nombre, Materia o Estado en la Vista Tabla de `/admin/horarios`
- **THEN** las celdas de la tabla actualizan al instante la información mostrada y conservan esa preferencia al recargar la página

### Requirement: Envío individual de recordatorio por correo desde la agenda docente
El sistema SHALL ofrecer un botón **"Enviar recordatorio"** junto a cada alumno/sesión activa dentro del detalle de un turno en `/admin/horarios` (disponible tanto en Vista Lista como al seleccionar una celda en Vista Tabla), enviando un único correo por la sesión completa (`session_group_id`) y registrando el envío en `notification_logs`.

#### Scenario: Docente envía recordatorio a una única reserva desde la tabla
- **WHEN** el Administrador selecciona una celda ocupada en la Vista Tabla de `/admin/horarios` y presiona "Enviar recordatorio" sobre una sesión específica
- **THEN** el sistema envía únicamente el correo de confirmación de esa sesión completa al alumno correspondiente y marca `confirmation_sent_at`

### Requirement: Visibilidad de duración de sesión, monto cobrado y tarifas rápidas en Agenda
El sistema SHALL mostrar en cada fila de reserva dentro de `/admin/horarios` el rango horario completo y la duración de su sesión, SHALL mostrar el monto efectivamente cargado en Cuenta Corriente dentro del badge de clases dictadas (`Dictada · $ X`), y SHALL ofrecer en el formulario de **Marcar Dictada** la tarifa base proporcional precargada junto con atajos de las tarifas activas vigentes.

#### Scenario: Docente revisa una clase marcada como Dictada en Agenda
- **WHEN** el Administrador visualiza una franja con una reserva marcada como `Dictada` en `/admin/horarios`
- **THEN** ve el rango horario y duración de la sesión y el badge muestra el monto exacto cobrado (por ejemplo `Dictada · $ 8.000`)

### Requirement: Filtros Mañana/Tarde y visibilidad de modalidad Presencial/Virtual en Agenda Docente
El sistema SHALL ofrecer filtros rápidos de turno (`Todos`, `Mañana`, `Tarde`) en `/admin/horarios` aplicables a Vista Lista y Vista Tabla, SHALL permitir elegir modalidad `Presencial` o `Virtual` al inscribir alumnos manualmente, y SHALL incluir la casilla `Modalidad` dentro de `"Mostrar en celdas"` de la Vista Tabla.

#### Scenario: Docente filtra turno Tarde y activa Modalidad en la tabla semanal
- **WHEN** el Administrador selecciona el filtro `Tarde` y tilda `Modalidad` en `"Mostrar en celdas"` en `/admin/horarios`
- **THEN** la agenda muestra únicamente franjas del turno tarde y las celdas ocupadas indican si la clase es Presencial o Virtual

### Requirement: Paneles de herramientas desplegables y paleta de colores diferenciada por alumno en Agenda
El sistema SHALL mostrar colapsados por defecto los paneles "Agregar franja puntual" y "Acciones por rango" detrás de botones desplegables destacados en `/admin/horarios` para priorizar la agenda en pantallas móviles, y SHALL asignar colores distintivos de alto contraste por alumno en el pill de horario/duración, borde de reserva y celdas de la Vista Tabla.

#### Scenario: Docente abre /admin/horarios desde el celular con varios alumnos inscriptos
- **WHEN** el Administrador ingresa a `/admin/horarios`
- **THEN** visualiza la agenda inmediatamente sin formularios abiertos bloqueando la pantalla, puede desplegar "Agregar franja puntual" o "Acciones por rango" en un clic, y distingue a cada alumno por su color asignado con el rango horario legible en ambos temas
