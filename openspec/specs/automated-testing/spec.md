# automated-testing Specification

## Purpose

TBD - created by archiving change automated-test-suite. Update Purpose after archive.

## Requirements

### Requirement: Suite de tests unitarios de lógica de dominio
El proyecto SHALL contar con una suite ejecutable mediante `npm test` (Vitest) que verifique validaciones de perfil, cálculos de fechas/horarios, formato monetario y plantillas de correo transaccional.

#### Scenario: Ejecución de tests unitarios
- **WHEN** se ejecuta `npm test` en la raíz del repositorio
- **THEN** todos los tests unitarios pasan con código de salida `0` sin requerir conexión externa

### Requirement: Verificación transaccional de reglas SQL y RLS
El proyecto SHALL verificar en PostgreSQL (dentro de transacciones revertidas con `ROLLBACK`) las reglas de privacidad de invitados, modalidades de cupo, marcado parcial de clases dictadas, baja/eliminación segura de alumnos y anti-escalada de roles.

#### Scenario: Verificación SQL sin alterar datos de producción
- **WHEN** se ejecuta la verificación transaccional de reglas de dominio en Supabase
- **THEN** todas las aserciones de negocio y seguridad RLS se cumplen y no quedan registros de prueba persistidos

### Requirement: Suite E2E de navegación pública, privacidad, temas y responsividad
El proyecto SHALL contar con tests E2E ejecutables mediante `npm run test:e2e` (Playwright) que verifiquen vistas públicas, redirección de rutas privadas sin sesión, persistencia de Modo Oscuro/Claro y diseño responsivo en `375px`.

#### Scenario: Ejecución de tests E2E en navegador
- **WHEN** se ejecuta `npm run test:e2e` contra la aplicación local
- **THEN** todas las pruebas de navegación, privacidad, tema visual y viewport `375px` pasan correctamente

### Requirement: Cobertura de pruebas y contra-pruebas para validadores, urgencia, cuenta corriente, correos docentes y RLS familiar
La suite de tests automatizados SHALL incluir pruebas positivas y contra-pruebas negativas para todos los validadores de formularios, clasificación de urgencia en `/admin`, cálculos de saldo a favor/deuda previa, plantillas de correo al docente, protección de rutas `/admin/configuracion` y aislamiento RLS de vínculos Padre/Tutor ↔ Alumno.

#### Scenario: Ejecución de suite unitaria y E2E en verde
- **WHEN** se ejecuta `npm test` y `npm run test:e2e`
- **THEN** todos los tests positivos y contra-pruebas negativas pasan con 0 fallos.
