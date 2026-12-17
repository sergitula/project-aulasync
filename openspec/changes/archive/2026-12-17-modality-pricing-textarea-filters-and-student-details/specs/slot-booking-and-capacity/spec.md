## ADDED Requirements

### Requirement: Modalidad Presencial o Virtual, aviso de confirmación obligatoria y visualización de datos propios en /horarios
El sistema SHALL permitir seleccionar la modalidad **Presencial** o **Virtual** al reservar una clase, SHALL mostrar un aviso destacado en `/horarios` indicando que la confirmación de reservas es obligatoria (notificada por correo electrónico o confirmable por WhatsApp), y SHALL permitir al alumno autenticado configurar mediante checkboxes qué datos propios (`Materia`, `Modalidad`, `Tema / Grupo`) visualizar en sus turnos reservados sin exponer jamás datos personales de otros alumnos.

#### Scenario: Alumno reserva clase virtual y configura qué datos ver en sus turnos
- **WHEN** un alumno autenticado reserva un horario seleccionando modalidad `Virtual` y activa los checkboxes `Materia` y `Modalidad` en `/horarios`
- **THEN** la reserva queda guardada con modalidad `Virtual`, se visualiza el aviso de confirmación obligatoria y sus celdas "Tu turno ×" muestran su materia y modalidad sin exponer información de otros alumnos
