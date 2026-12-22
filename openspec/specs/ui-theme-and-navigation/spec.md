# ui-theme-and-navigation Specification

## Purpose

Definir el sistema de temas Oscuro (por defecto) y Claro, la barra de navegación simplificada con menú agrupado de Panel docente y avatar de Google, el uso de iconos consistentes, el filtro explícito por alumno en Cuenta Corriente, la terminología limpia (Estricta/Mixta) y la responsividad hasta `375px`.

## Requirements

### Requirement: Sistema de temas Oscuro por defecto y Claro intercambiable
El sistema SHALL iniciar en **Modo Oscuro** por defecto (paleta oscura profunda con acento menta-esmeralda), ofrecer un interruptor accesible Sol/Luna para alternar entre Modo Oscuro y Modo Claro, y persistir la elección del usuario en `localStorage` sin parpadeo al recargar.

#### Scenario: Usuario ingresa por primera vez y cambia a modo claro
- **WHEN** un visitante abre la plataforma por primera vez y luego presiona el botón de cambio de tema en la barra superior
- **THEN** la interfaz se renderiza inicialmente en Modo Oscuro, cambia instantáneamente a Modo Claro al presionar el botón y mantiene el Modo Claro al recargar

### Requirement: Barra de navegación limpia con menú Panel docente y Avatar de Google
El sistema SHALL agrupar las herramientas administrativas (*Resumen*, *Agenda*, *Cuenta corriente*, *Precios*, *Alumnos*, *Materias* y *Reportes*) dentro de un desplegable **`Panel docente`** (y menú móvil en pantallas pequeñas), y mostrar el avatar de Google del usuario autenticado (o sus iniciales) con un menú que muestre sus datos, acceso a `/perfil` y cierre de sesión.

#### Scenario: Administrador navega entre secciones docentes y abre su menú de perfil
- **WHEN** el Administrador abre el desplegable `Panel docente` o hace clic en su avatar de Google en la barra superior
- **THEN** accede a todas las secciones administrativas sin saturar la barra superior y visualiza su perfil con enlaces a editar datos y cerrar sesión

### Requirement: Terminología limpia, filtro puntual por alumno y responsividad 375px
El sistema SHALL utilizar exclusivamente los nombres **Estricta** y **Mixta** (sin menciones a "Cambio de Chip"), ofrecer un selector explícito para filtrar movimientos por un alumno específico en `/admin/cuenta-corriente`, e implementar diseño responsivo con tablas desplazables y columna de horario fija compatible con pantallas desde `375px`.

#### Scenario: Docente filtra el Libro Mayor por un alumno puntual
- **WHEN** el Administrador selecciona un alumno específico en el filtro de `/admin/cuenta-corriente`
- **THEN** el listado de movimientos muestra exclusivamente los cargos y pagos de ese alumno junto a su saldo individual

### Requirement: Navegación confiable sin redirecciones obsoletas en caché
El sistema SHALL desactivar el prefetch agresivo que cachea redirecciones de rutas autenticadas, invalidar la caché de layout al cerrar o cambiar de sesión, y gestionar los menús desplegables de la barra de navegación sin interferir con los clics sobre enlaces.

#### Scenario: Usuario cambia de cuenta y navega por rutas privadas
- **WHEN** un usuario cierra sesión con una cuenta (Admin o Alumno), inicia sesión con otra y hace clic en enlaces privados como `/mi-cuenta` o `/admin/cuenta-corriente`
- **THEN** la aplicación navega directamente al destino solicitado en el primer clic sin redirecciones obsoletas ni necesidad de recargar la página

### Requirement: Modal de confirmación reutilizable para acciones críticas
El sistema SHALL utilizar un componente `ConfirmModal` reutilizable (compatible con Modo Oscuro y Modo Claro, cierre por `Escape` y variantes semánticas) para confirmar acciones destructivas o sensibles, incluyendo la cancelación de reservas por parte de alumnos en `/horarios` y `/mis-clases`, las acciones de asistencia y limpieza en `/admin/horarios`, bajas/eliminaciones en `/admin/alumnos`, anulaciones/reseteos en `/admin/cuenta-corriente` y eliminación de tarifas en `/admin/precios`.

#### Scenario: Alumno intenta cancelar una reserva desde /horarios
- **WHEN** un alumno hace clic en "Cancelar reserva" en `/horarios` o `/mis-clases`
- **THEN** se abre el `ConfirmModal` detallando la reserva y solo se ejecuta la cancelación si el usuario confirma explícitamente

### Requirement: Modo Claro de paleta cálida suave y alto contraste en reservas propias
El sistema SHALL renderizar el Modo Claro con una paleta cálida y suave (sin blanco puro encandilante) manteniendo contraste legible, y SHALL destacar visualmente los turnos ya reservados por el alumno ("Tu turno ×") en `/horarios` con un estilo sólido claramente diferenciable de los turnos libres.

#### Scenario: Alumno visualiza sus turnos reservados y alterna a Modo Claro
- **WHEN** un alumno con reservas activas abre `/horarios` en Modo Oscuro o Modo Claro
- **THEN** sus turnos reservados resaltan con relleno sólido de alto contraste frente a los horarios libres y el Modo Claro utiliza tonos cálidos suaves

### Requirement: Favicon oficial de AulaSync en pestañas del navegador
El sistema SHALL reemplazar el favicon por defecto de Next.js por un ícono SVG (`src/app/icon.svg`) coherente con el logotipo de AulaSync.

#### Scenario: Usuario abre AulaSync en el navegador
- **WHEN** un visitante abre cualquier ruta de la plataforma
- **THEN** la pestaña del navegador muestra el ícono del logotipo de AulaSync en lugar de la "N" de Next.js

### Requirement: Formularios administrativos colapsables para priorizar datos en móvil y escritorio
El sistema SHALL mostrar colapsados por defecto detrás de botones desplegables los formularios de creación extensos en `/admin/alumnos`, `/admin/cuenta-corriente`, `/admin/precios` (cuando existan tarifas), `/admin/horarios` en la pestaña Plantilla semanal (cuando existan bloques) y el selector de fechas personalizadas en `/admin/reportes`, priorizando la visibilidad inmediata de los datos principales.

#### Scenario: Docente accede a /admin/alumnos o /admin/cuenta-corriente desde celular
- **WHEN** el Administrador abre `/admin/alumnos`, `/admin/cuenta-corriente`, `/admin/precios` o `/admin/reportes`
- **THEN** visualiza de inmediato los listados y acciones principales sin recuadros de formularios bloqueando la pantalla, y puede desplegar el formulario correspondiente en un clic

### Requirement: Indicadores de carga intermedios con ícono y mensaje
Todas las rutas principales de la aplicación SHALL mostrar un estado de carga intermedio (`PageLoadingState`) con un ícono visible y un mensaje breve contextual en lugar de bloques grises vacíos durante la navegación o carga en servidor.

#### Scenario: Navegación entre secciones
- **WHEN** un usuario navega entre `/horarios`, `/precios`, `/mis-clases`, `/mi-cuenta`, `/perfil` o cualquiera de las pantallas de `/admin/*`
- **THEN** mientras carga la ruta se presenta un indicador centrado con ícono temático animado y texto corto descriptivo.

### Requirement: Separación visual de controles de alumno para el rol docente
Cuando el usuario autenticado tiene rol `admin`, la interfaz SHALL ocultar los accesos exclusivos de alumno (`Mis clases`, `Mi cuenta`) en la barra de navegación y mostrar `/horarios` en modo vista previa sin permitir auto-reservarse.

#### Scenario: Docente navega por el navbar y la grilla pública
- **WHEN** un usuario con rol `admin` visualiza el navbar o ingresa a `/horarios`
- **THEN** no ve `Mis clases` ni `Mi cuenta` en la navegación, y en `/horarios` ve la disponibilidad en modo vista previa con un acceso directo a `/admin/horarios` para inscribir alumnos.

### Requirement: Scroll automático al formulario de reserva en /horarios
En la grilla de `/horarios`, seleccionar cualquier franja disponible SHALL desplazar suavemente la vista hacia el panel de reserva incluso cuando ya había otra franja seleccionada previamente.

#### Scenario: Alumno cambia de franja desde la parte inferior de la tabla
- **WHEN** un alumno ya seleccionó una franja y luego hace clic en otra franja ubicada más abajo en la tabla
- **THEN** la ventana realiza scroll suave hasta el panel de reserva actualizado.

### Requirement: Cambio de vista Docente / Alumno para administradores
Los usuarios con rol real `admin` SHALL contar con un botón en el menú desplegable de su perfil para alternar entre "Vista Docente" y "Vista Alumno" sin modificar su rol en la base de datos.

#### Scenario: Administrador activa Vista Alumno y vuelve a Vista Docente
- **WHEN** un administrador hace clic en "Cambiar a vista Alumno" en el menú de su perfil
- **THEN** la navegación y `/horarios` muestran la experiencia exacta de un alumno habilitado, manteniendo en el menú del perfil la opción "Volver a vista Docente" para regresar inmediatamente.

### Requirement: Centrado de tarjetas en grillas incompletas
Las grillas de tarjetas de navegación en `/admin` y la cartelera de tarifas en `/precios` SHALL centrar las filas finales cuando contengan menos de 3 elementos en escritorio.

#### Scenario: Grilla de 7 accesos rápidos en /admin
- **WHEN** se renderizan las 7 tarjetas de acceso rápido en `/admin` en escritorio
- **THEN** las 2 filas completas muestran 3 tarjetas cada una y la última tarjeta aparece centrada horizontalmente.

### Requirement: Validación inline campo por campo con react-hook-form
Todos los formularios principales de creación y edición SHALL validar cada campo en cliente con `react-hook-form` (`noValidate`), resaltando el input inválido en rojo y mostrando el mensaje de error específico debajo del campo.

#### Scenario: Usuario ingresa un dato inválido en un formulario
- **WHEN** un usuario deja vacío un campo requerido o ingresa un formato inválido (correo mal formado, monto <= 0, WhatsApp demasiado corto, hora de fin <= hora de inicio)
- **THEN** el campo se marca con borde rojo y aparece una advertencia clara en rojo directamente debajo de ese input antes de enviar al servidor.

### Requirement: Notificaciones transitorias globales con Sonner
Todas las acciones de creación, edición, eliminación, notificación y cambio de estado SHALL informar su resultado mediante toasts de `sonner` desde una única instancia `<Toaster />` montada en `src/app/layout.tsx`, respetando el tema oscuro/claro activo y evitando párrafos inline que empujen el layout.

#### Scenario: Resultado de acción mostrado como toast de Sonner
- **WHEN** el docente o alumno ejecuta una acción (por ejemplo, revertir una clase, marcar dictada, registrar un pago, actualizar perfil o enviar un recordatorio)
- **THEN** el feedback aparece como un toast breve (`toast.success` o `toast.error`) con botón de cierre sin insertar párrafos inline dentro de la tarjeta o fila.

### Requirement: Jerarquía móvil de acciones y menú táctil en el Panel Docente
El panel administrativo del docente SHALL adaptar su ergonomía en pantallas móviles (`< 768px`, especialmente `360px–430px`) preservando intacta la distribución de escritorio (`md:` / `lg:`).

#### Scenario: Menú táctil MobileActionSheet en Agenda, Alumnos y Precios
- **WHEN** el docente visualiza la Agenda (`/admin/horarios`), Padrón de Alumnos (`/admin/alumnos`) o Admin Precios (`/admin/precios`) desde un dispositivo móvil (`< 768px`)
- **THEN** cada tarjeta muestra únicamente su acción principal con objetivo táctil cómodo (`>= 36px–40px`) y agrupa las acciones secundarias y destructivas en un botón `⋯` que abre un *bottom sheet* accesible (cierre por backdrop o tecla `Escape`, separando acciones destructivas en rojo)
- **AND** en pantallas de escritorio (`>= 768px`) se conservan los botones inline actuales sin alteraciones.

#### Scenario: Filtros colapsables, carriles horizontales y tarjetas de saldo en móvil
- **WHEN** el docente navega Agenda, Configuración, Alumnos, Cuenta Corriente o Resumen en móvil (`< 768px`)
- **THEN** los filtros de Agenda se colapsan bajo un botón `Filtros` con contador de activos junto al selector `Lista / Tabla`, las pestañas/filtros largos se desplazan horizontalmente sin apilarse en múltiples filas, y *Saldos por alumno* en Cuenta Corriente se presenta como tarjetas tocables sin scroll horizontal forzado.

### Requirement: Disparo garantizado de toasts Sonner en modales y ubicación inferior
Todas las acciones de mutación confirmadas mediante `ConfirmModal` o formularios directos SHALL emitir su toast de Sonner al resolverse la Server Action —incluso si la fila o tarjeta que disparó la acción se desmonta inmediatamente tras `revalidatePath`—, y el contenedor global `<Toaster />` SHALL ubicarse en `bottom-right` para no obstruir la barra de navegación superior.

#### Scenario: Acción destructiva o de cambio de estado desde modal
- **WHEN** el docente confirma *Marcar Dictada*, *No dictada*, *Quitar del turno*, *Eliminar turno*, *Anular movimiento*, *Resetear ganancias*, *Eliminar tarifa*, *Limpiar historial* o *Eliminar alumno*
- **THEN** se muestra inmediatamente un toast Sonner en la zona inferior (`bottom-right`) confirmando el resultado o detallando el error, aunque la fila o modal ya se haya desmontado.

### Requirement: Validación RHF en Configuración global y compatibilidad con modalidad Estricta
El formulario de *Configuración global* y *Recordatorios a alumnos* en `/admin/configuracion` SHALL usar `react-hook-form` con `noValidate` y `<FieldError />` debajo de cada campo, sin tooltips nativos del navegador.

#### Scenario: Guardar configuración global en modalidad Estricta
- **WHEN** el docente selecciona `Modalidad global = Estricta` y el campo `Cupo mixto por defecto` tiene valor `1` (o está deshabilitado por ser modalidad estricta)
- **THEN** el formulario permite guardar sin errores de mínimo 2 y muestra confirmación vía toast Sonner; solo exige rango `2–20` con mensaje rojo inline (`<FieldError />`) cuando la modalidad seleccionada es `Mixta`.

### Requirement: Selector de columnas de tabla con chips toggle y ancho adaptable
Los selectores de campos visibles en celdas (`Mostrar en celdas` en `/admin/horarios` y `Mostrar en mis turnos` en `/horarios`) SHALL renderizarse como botones toggle tipo chip (`aria-pressed`) estilizados con el tema oscuro/claro de AulaSync, y la tabla de Agenda SHALL adaptar su ancho mínimo según la cantidad de días visibles para evitar recortes innecesarios en móvil.

#### Scenario: Personalizar columnas visibles en Vista Tabla desde móvil
- **WHEN** el docente o alumno activa la Vista Tabla en móvil (`< 640px`)
- **THEN** los controles de campos visibles se muestran como chips táctiles ordenados sin checkboxes nativos desalineados
- **AND** si hay 1 o 2 días en la tabla, las celdas encajan dentro del ancho del teléfono sin desplazarse fuera de pantalla.

### Requirement: Controles toggle modernos en lugar de checkboxes nativos en toda la aplicación
Todos los controles booleanos de selección en AulaSync (móvil y escritorio) SHALL renderizarse mediante el componente `ToggleChip` estilizado con la paleta esmeralda/menta del tema oscuro y claro, sin checkboxes nativos visibles del navegador, preservando accesibilidad por teclado y compatibilidad con `FormData` y `react-hook-form`.

#### Scenario: Interacción con chips toggle en formularios, filtros y modales
- **WHEN** el docente o alumno activa o desactiva opciones booleanas en Agenda, Plantilla semanal, Configuración, Cuenta Corriente, Precios o Disponibilidad de horarios
- **THEN** el control muestra el estilo de chip/tarjeta toggle con ícono de confirmación (`LuCheck`) coherente en modo oscuro y modo claro, tanto en móvil como en escritorio.

### Requirement: Ancho mínimo adaptable en tabla de disponibilidad `/horarios`
La tabla de disponibilidad pública/alumno en `/horarios` SHALL adaptar su ancho mínimo según la cantidad de días mostrados (`tableDates.length`) para evitar recortes laterales en móvil cuando se visualizan 1 o 2 días.

#### Scenario: Tabla de `/horarios` con 1 o 2 días en pantalla móvil
- **WHEN** un visitante o alumno abre la Vista Tabla en `/horarios` desde móvil y hay 1 o 2 días disponibles
- **THEN** la tabla ocupa exactamente el ancho disponible sin forzar `min-w-[640px]` ni recortar el contenido de las celdas.

### Requirement: Cabeceras de seguridad HTTP y Content Security Policy en `next.config.ts`
Todas las respuestas servidas por la aplicación Next.js (`source: "/(.*)"`) SHALL incluir cabeceras de seguridad HTTP defensivas compatibles con Next.js 16 (`cacheComponents: true`), Google OAuth y Supabase, sin bloquear recursos legítimos ni romper rutas API o redirecciones.

#### Scenario: Verificación de cabeceras en respuestas de páginas y API
- **WHEN** un cliente solicita cualquier ruta de AulaSync
- **THEN** la respuesta incluye `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` y `Content-Security-Policy` con `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `connect-src` habilitado para `'self'` y Supabase (HTTP/WSS), e `img-src` habilitado para `'self'`, `data:` y avatares de Google (`https://*.googleusercontent.com`)
- **AND** no se emite `Cross-Origin-Embedder-Policy: require-corp` ni se fuerza renderizado dinámico con nonces incompatible con Partial Prerendering.

### Requirement: Idempotencia atómica en envío de recordatorios por correo
Los procesos de envío de recordatorios a alumnos (`sendPendingConfirmations`) y al docente (`sendTeacherUpcomingReminders`) SHALL reclamar atómicamente la sesión actualizando su marca de envío (`confirmation_sent_at` / `teacher_reminder_sent_at`) únicamente cuando sea `NULL` antes de invocar al proveedor SMTP/Resend, revirtiendo la marca a `NULL` si el envío falla o no existe proveedor.

#### Scenario: Ejecución concurrente del cron y del envío manual
- **WHEN** el cron automático y una acción manual se disparan simultáneamente sobre la misma sesión pendiente
- **THEN** solo la ejecución que reclama filas con `*_sent_at IS NULL` despacha el correo y la otra omite la sesión, evitando correos duplicados.

### Requirement: Consistencia de formatos `es-AR` y corrección de bugs visuales críticos (Fase 1)
La interfaz de AulaSync SHALL unificar formatos 24 h, moneda sin espacio extra tras `$`, plurales correctos y teléfonos argentinos legibles, y resolver los truncamientos y contradicciones críticas en tablas, Alumnos, Reportes y Configuración.

#### Scenario: Cabecera sin contradicciones y configuración global limpia
- **WHEN** el docente abre `/admin/configuracion` con recordatorios a alumnos en Modo Manual
- **THEN** el indicador del servicio automático se muestra a nivel general aclarando en su tooltip qué canal está automático y cuál en manual, `Antelación` se edita únicamente en *Notificaciones a alumnos*, y en *Configuración global* el campo de cupo máximo aparece únicamente al elegir modalidad `Mixta` junto a `Moneda` como selector válido.

### Requirement: Claridad operativa en `/horarios`, `/precios`, `Agenda` y `Alumnos` (Fase 2)
Las vistas principales de reserva y gestión operativa SHALL reducir el ruido visual y el scroll innecesario, usar filtros con `Todos` en primera posición y badges numéricos discretos, estructurar `Acciones por rango` en 2 pasos (selección de rango y acción con pestañas) y aplicar colores semánticos consistentes (ámbar para acciones reversibles, rojo para destructivas).

#### Scenario: Gestión operativa por rango y padrón de alumnos
- **WHEN** el docente abre `Acciones por rango` en Agenda o gestiona alumnos en `/admin/alumnos`
- **THEN** selecciona fechas y horas con atajos agrupados (Paso 1) y elige entre `Bloquear` (ámbar), `Cambiar cupo` (primario) o `Eliminar vacíos` (rojo) en Paso 2
- **AND** en Alumnos ve `Todos` primero con badges numéricos, teléfono formateado con enlace directo a WhatsApp y formulario de Alta manual con campos obligatorios marcados con `*` y botón `Cancelar`.

### Requirement: Consistencia visual y copy limpio en pantallas administrativas de gestión (Fase 3)
El sistema MUST mantener una jerarquía uniforme de botones, badges numéricos sin paréntesis, pluralización correcta en español rioplatense y formatos `es-AR` (`DD/MM/YYYY`, 24 h y montos con `tabular-nums`) en `Resumen`, `Cuenta corriente`, `Precios`, `Materias`, `Reportes Excel` y `Configuración`, sin remover ninguna funcionalidad existente.

#### Scenario: Resumen balanceado y sin plurales con paréntesis
- **WHEN** el docente ingresa a `/admin`
- **THEN** visualiza la modalidad global como chip compacto con tooltip, KPIs y alertas pluralizados correctamente, `CountBadge` en `Solo hoy` / `Todas`, y los 7 accesos rápidos organizados en una grilla 3×2 con `Configuración y notificaciones` como barra horizontal debajo.

#### Scenario: Cuenta corriente clara y jerarquía de acciones consistente
- **WHEN** el docente opera en `/admin/cuenta-corriente`
- **THEN** visualiza el alcance del período en la cabecera de Ganancias, KPIs sin paréntesis (`Ganancias cobradas`, `Facturado en clases`, `Pendiente a cobrar` con subtítulo `Saldo total global`), botones cortos (`+ Registrar pago` primario y `+ Registrar cargo` secundario), y movimientos con hora 24 h, ícono direccional y `Anular` en estilo ghost.

#### Scenario: Precios, Materias, Reportes Excel y Configuración uniformes
- **WHEN** el docente navega por `/admin/precios`, `/admin/materias`, `/admin/reportes` y `/admin/configuracion`
- **THEN** visualiza `CountBadge` en contadores de secciones y pestañas, estado explícito `Visible` / `Oculta` en tarifas, tooltip ámbar informativo al desactivar materias, tarjetas de reportes con 3 bullets escaneables y fechas en `DD/MM/YYYY`, y sub-pestañas limpias en Configuración con envío manual separado e ícono de papelera en `Limpiar historial`.

### Requirement: Tablas oscuras legibles, hovers consistentes y re-registro seguro tras eliminación de alumno (Fase 4)
El sistema MUST garantizar contraste correcto en modo oscuro para tablas y estados `:hover`, permitir el re-registro limpio vía Google de un alumno previamente eliminado sin errores de perfil inexistente, y mantener coherencia visual en pestañas segmentadas, tarjetas de reportes seleccionables y formularios de configuración.

#### Scenario: Separador Mañana/Tarde condicionado al filtro de turno
- **WHEN** el usuario visualiza la Vista Tabla en `/horarios` o `/admin/horarios`
- **THEN** la columna izquierda `Horario` es siempre legible con fondo oscuro armonizado, el pie de tabla no muestra fondos claros en modo oscuro, y el separador `Turno tarde` aparece únicamente cuando el filtro activo es `Todos los turnos` y existen franjas de ambos turnos.

#### Scenario: Alumno eliminado con Google vuelve a iniciar sesión
- **WHEN** un docente elimina un alumno sin historial vinculado a Google y esa persona vuelve a ingresar con Google y completa `/onboarding`
- **THEN** `deleteStudentByAdmin` limpia el usuario de Auth cuando el cliente service-role está disponible y `completeOnboarding` crea automáticamente el perfil con `can_book = false` si no existiera, guardando sus datos sin errores.

#### Scenario: Reportes seleccionables y Configuración unificada
- **WHEN** el docente opera en `/admin/reportes` y `/admin/configuracion`
- **THEN** en Reportes puede seleccionar cualquiera de las 3 tarjetas y descargar mediante un único botón primario centrado debajo; en Configuración → Alumnos oculta la antelación en modo Manual, guarda preferencias y avisos manuales con un solo botón `Guardar cambios`, separa claramente las dos opciones de envío manual, y en Docente/Global distribuye los campos sin espacio vacío sobrante.

### Requirement: Navegación administrativa sin redundancia y acciones alineadas al encabezado (Fase 5)
El sistema MUST eliminar menús duplicados en el navbar del docente (sub-barra solo en escritorio sin dropdown repetido, menú hamburguesa en móvil) y alinear consistentemente los botones primarios de acción a la derecha del encabezado o barra de pestañas en `Agenda`, `Cuenta corriente`, `Precios`, `Alumnos` y `Materias`, encerrando los filtros de `Agenda` en un recuadro contenedor.

#### Scenario: Navbar del docente en escritorio y móvil
- **WHEN** el docente navega por `/admin/*` en escritorio (`>= md`)
- **THEN** el enlace `Panel docente` del navbar lleva directamente a `/admin` sin abrir un desplegable redundante, y la sub-barra horizontal muestra las 8 secciones (con etiqueta `Precios`).
- **WHEN** el docente navega por `/admin/*` en móvil (`< md`)
- **THEN** la sub-barra horizontal no se renderiza y toda la navegación del panel se accede desde el menú hamburguesa (`☰`).

#### Scenario: Encabezados y barra de filtros consistentes en Panel Docente
- **WHEN** el docente abre `Agenda`, `Cuenta corriente`, `Precios`, `Alumnos` o `Materias`
- **THEN** visualiza el título a la izquierda y los botones de acción alineados a la derecha en la misma cabecera (o a la derecha de las pestañas en `Agenda`), y en `Agenda` los filtros se presentan dentro de un recuadro contenedor uniforme.

### Requirement: Equilibrio visual de tarjeta única en `/precios`
Cuando exista exactamente una tarifa activa publicada en `/precios`, el sistema MUST presentar la información descriptiva y condiciones en la columna izquierda y el precio junto al botón `Reservar turno` en un panel destacado separado a la derecha, manteniendo intacta la grilla cuando existan 2 o más tarifas.

#### Scenario: Cartelera con una única tarifa activa
- **WHEN** un visitante o alumno abre `/precios` y hay exactamente 1 ítem activo
- **THEN** visualiza tipo, título, descripción y condiciones a la izquierda, y el precio destacado con el botón `Reservar turno` separado en un sub-panel a la derecha.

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
