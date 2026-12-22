## ADDED Requirements

### Requirement: Control de reservas online, período de receso y modo mantenimiento desde Configuración Global
El sistema MUST permitir al docente administrador habilitar o deshabilitar reservas online de alumnos, activar un período de receso con fecha estimada de regreso y mensaje, y activar un modo mantenimiento con lista dinámica de correos autorizados de prueba (sin exponer dicha lista a usuarios no administradores y manteniendo activo el cron de correos).

#### Scenario: Reservas online desactivadas (modo solo consulta)
- **WHEN** el docente desactiva `Permitir reservas online de alumnos` en Configuración → Global
- **THEN** la grilla `/horarios` permanece visible en modo solo lectura sin botones de nueva reserva, muestra un aviso claro con enlace a WhatsApp del docente, y `bookSlotAction` rechaza nuevas reservas en el servidor mientras el docente sigue operando manualmente desde Agenda.

#### Scenario: Período de receso activo
- **WHEN** el docente activa el período de receso con fecha de regreso y mensaje opcional
- **THEN** la landing page (`/`) muestra una tarjeta de aviso de receso en el espacio derecho del hero, `/horarios` muestra el banner de receso y pausa automáticamente las nuevas reservas online, las vistas de alumno muestran una cinta discreta informativa, y `/mi-cuenta` y `/precios` siguen siendo consultables.

#### Scenario: Modo mantenimiento con cuentas de prueba dinámicas
- **WHEN** el docente activa el modo mantenimiento y agrega correos en la lista de pruebas
- **THEN** los visitantes anónimos y alumnos fuera de la lista son redirigidos a `/mantenimiento` (con acceso a `/login` y contacto WhatsApp), los administradores y los correos de la lista acceden normalmente con su rol real visualizando una cinta ámbar recordatoria, y `/api/cron/send-confirmations` permanece operativo.

### Requirement: Cambio confiable entre vista Docente y vista Alumno
El sistema MUST ejecutar el cambio entre vista Docente y vista Alumno desde el menú de perfil del navbar sin bloqueos ni estados congelados, incluso al accionarlo desde `/horarios` o `/admin`.

#### Scenario: Administrador alterna entre vista Docente y vista Alumno
- **WHEN** el administrador hace clic en `Cambiar a vista Alumno` o `Volver a vista Docente`
- **THEN** el menú muestra estado de carga, actualiza la cookie HTTP-only en servidor y navega limpiamente a `/horarios` o `/admin` reflejando la vista elegida en el primer clic.
