## ADDED Requirements

### Requirement: Navegación confiable sin redirecciones obsoletas en caché
El sistema SHALL desactivar el prefetch agresivo que cachea redirecciones de rutas autenticadas, invalidar la caché de layout al cerrar o cambiar de sesión, y gestionar los menús desplegables de la barra de navegación sin interferir con los clics sobre enlaces.

#### Scenario: Usuario cambia de cuenta y navega por rutas privadas
- **WHEN** un usuario cierra sesión con una cuenta (Admin o Alumno), inicia sesión con otra y hace clic en enlaces privados como `/mi-cuenta` o `/admin/cuenta-corriente`
- **THEN** la aplicación navega directamente al destino solicitado en el primer clic sin redirecciones obsoletas ni necesidad de recargar la página
