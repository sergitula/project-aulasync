# Spec Delta: automated-testing

## ADDED Requirements

### Requirement: Cobertura de pruebas y contra-pruebas para validadores, urgencia, cuenta corriente, correos docentes y RLS familiar
La suite de tests automatizados SHALL incluir pruebas positivas y contra-pruebas negativas para todos los validadores de formularios, clasificación de urgencia en `/admin`, cálculos de saldo a favor/deuda previa, plantillas de correo al docente, protección de rutas `/admin/configuracion` y aislamiento RLS de vínculos Padre/Tutor ↔ Alumno.

#### Scenario: Ejecución de suite unitaria y E2E en verde
- **WHEN** se ejecuta `npm test` y `npm run test:e2e`
- **THEN** todos los tests positivos y contra-pruebas negativas pasan con 0 fallos.
