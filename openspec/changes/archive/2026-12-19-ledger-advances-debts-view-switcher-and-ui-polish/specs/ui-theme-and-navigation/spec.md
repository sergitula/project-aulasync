# Spec Delta: ui-theme-and-navigation

## ADDED Requirements

### Requirement: Cambio de vista Docente / Alumno para administradores
Los usuarios con rol real `admin` SHALL contar con un botón en el menú desplegable de su perfil para alternar entre "Vista Docente" y "Vista Alumno" sin modificar su rol en la base de datos.

#### Scenario: Administrador activa Vista Alumno y vuelve a Vista Docente
- **WHEN** un administrador hace clic en "Cambiar a vista Alumno" en el menú de su perfil
- **THEN** la navegación y `/horarios` muestran la experiencia exacta de un alumno habilitado, manteniendo en el menú del perfil la opción "Volver a vista Docente" para regresar inmediatamente.
