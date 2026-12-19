# Spec Delta: ui-theme-and-navigation

## ADDED Requirements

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
