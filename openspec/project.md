# Proyecto: Plataforma de Gestión de Turnos, Clases Particulares y Cuenta Corriente

> Especificación base oficial del proyecto (`project-aulasync` / Supabase `clases-particulares`, ref `eivpfrshtylstydlxrpy`).

## 1. Objetivo General y Stack Tecnológico

Desarrollar una aplicación web moderna y autogestionable para gestionar los turnos, cupos, notificaciones y cuenta corriente de un docente de clases particulares personalizadas (Matemática, Física, Química, Programación, entre otras).

- **Frontend y Backend Unificado**: Next.js 16 (React 19 para la interfaz de usuario + Node.js mediante Server Actions y Route Handlers para lógica de negocio y envío de correos).
- **Estilos**: Tailwind CSS 4.
- **Base de Datos y Autenticación**: Supabase (PostgreSQL para datos relacionales, Supabase Auth para inicio de sesión con Google y Row Level Security para control de acceso por rol).
- **Metodología**: Spec-Driven Development (SDD) con OpenSpec dentro de Google Antigravity.

## 2. Autenticación, Onboarding y Niveles de Usuario

- **Inicio de Sesión con Google (Supabase Auth)**: Extracción automática del correo electrónico principal para las notificaciones del sistema.
- **Onboarding de Datos Reales**: La primera vez que un usuario ingresa con Google, si aún no tiene perfil verificado, el sistema presenta una pantalla rápida para registrar **Nombre real**, **Apellido** y **número de WhatsApp**. Estos datos pueden editarse posteriormente tanto desde el perfil del alumno como desde el panel administrativo del docente.
- **Alumnos creados manualmente y vinculación automática**: El docente puede crear alumnos manualmente (por ejemplo, alumnos de imprevisto sin cuenta Google previa) para registrar turnos o movimientos; si el alumno inicia sesión más adelante con Google usando el mismo correo, su cuenta se vincula automáticamente conservando su historial y saldo.
- **Rol Invitado (Público sin login)**: Puede consultar la grilla de disponibilidad horaria en tiempo real (sin visualizar datos personales de otros alumnos) y revisar la cartelera de precios y promociones vigentes.
- **Rol Alumno (Autenticado)**: Puede inscribirse en horarios disponibles, confirmar o cancelar su asistencia ante recordatorios, visualizar su cuenta corriente (clases dictadas, historial de pagos realizados y saldo pendiente o a favor) y editar sus datos personales.
- **Rol Administrador (Docente)**: Control total de la aplicación: gestión de alumnos y edición de sus datos personales, configuración de franjas horarias (mañana y tarde) y modalidad de cupos, bloqueo o suspensión de turnos, incorporación manual de alumnos por excepción, marcación de clases dictadas/no dictadas, administración de precios/promociones, registro de pagos flexibles y exportación de reportes en Excel.

## 3. Lógica de Horarios, Cupos Configurables y Excepciones

- **Configuración de Franjas Horarias**: El docente define una plantilla semanal recurrente de bloques horarios disponibles (turnos mañana y tarde) que genera franjas concretas por fecha, manteniendo la edición o bloqueo puntual de cualquier fecha, además de las materias que dicta. Zona horaria y moneda son parametrizables desde configuración global (por defecto `America/Argentina/Buenos_Aires` y `ARS`).
- **Regla Base por Defecto ("Cambio de Chip")**: Cada franja horaria admite 1 alumno por vez para evitar cambiar de materia simultáneamente. El sistema solo permite compartir un horario de manera automática cuando se trata de alumnos pertenecientes al mismo grupo/curso, en la misma materia y con los mismos temas.
- **Configuración Flexible de Cupo (Opcional desde Panel Admin)**: El docente puede configurar en cualquier momento (de forma global o por franja horaria) si mantiene la regla estricta (1 alumno / mismo grupo-tema) o si habilita un cupo mixto configurable (por ejemplo, permitir 2 o 3 alumnos simultáneos aunque sean de distintas materias o clases, si decide adaptarse a esa modalidad).
- **Excepción Manual del Docente ("Alumno de imprevisto")**: Aunque un horario ya esté ocupado con otra materia o figure completo, el docente cuenta con una acción directa para incorporar manualmente a un alumno adicional como excepción (por ejemplo, si un alumno se presenta sin turno previo y el docente decide hacerle un lugar).
- **Bloqueo y Deshabilitación de Turnos**: El administrador puede bloquear o deshabilitar horarios (nadie puede inscribirse en ellos). Si deshabilita un turno que ya tenía alumnos inscriptos, el sistema envía automáticamente un correo electrónico notificando la suspensión y mostrando enlaces directos a los demás horarios disponibles.

## 4. Notificaciones por Correo y Confirmación de Presencia

- **Canal de Notificación Activo (100% Correo Electrónico)**: Toda la comunicación automática (avisos de suspensión de turno con horarios alternativos, confirmaciones y alertas previas) funciona por correo electrónico mediante servicio transaccional en Node.js (Resend o Nodemailer).
- **Alerta de Confirmación Configurable**: El sistema envía un correo automático con antelación configurable desde el panel administrativo (por defecto, 2 horas antes del inicio del turno) incluyendo dos botones directos: **"Confirmo asistencia"** y **"No puedo asistir"**.
- **Liberación Instantánea de Cupo**: Si el alumno selecciona **"No puedo asistir"**, el sistema libera su lugar al instante en la grilla pública para que otro alumno pueda inscribirse.
- **Extensión Futura (WhatsApp)**: La integración con WhatsApp queda planificada como un módulo de extensión opcional a futuro, conservando desde ahora el campo de teléfono WhatsApp en el perfil del alumno para dejar la base lista.

## 5. Precios, Promociones y Cuenta Corriente (Libro Mayor)

- **Cartelera de Precios y Promociones**: Sección accesible para invitados y alumnos donde se publican tarifas por clase, packs y promociones junto con sus condiciones, completamente administrable por el docente.
- **Cuenta Corriente por Movimientos (Libro Mayor)**:
  - **Cargos únicamente por Clases Dictadas**: Reservar un turno no genera deuda por sí sola. El cargo se suma a la cuenta del alumno únicamente cuando el docente marca la clase como **"Dictada"**. Al marcarla, el sistema sugiere la tarifa base vigente de la cartelera de precios/promociones y permite al docente editar libremente el monto final antes de confirmar (sin exponer etiquetas ni referencias públicas sobre descuentos particulares). Si la clase no se realiza por un motivo externo, el docente la registra como **"No dictada"** y no se genera ningún cobro adicional.
  - **Pagos Flexibles (Abonos Parciales o Totales)**: Soporta cualquier acuerdo de pago (señas, cuotas, entrega de la mitad hoy y el resto la semana siguiente, o pagos adelantados). El docente carga cada abono con fecha, monto y nota aclaratoria.
  - **Transparencia para el Alumno**: En su sección personal, el alumno visualiza el detalle de clases dictadas, el historial cronológico de pagos realizados y su saldo actual (pendiente a pagar o saldo a favor).

## 6. Reportes y Exportación a Excel

- Módulo de descarga en formato Excel (`.xlsx`) dividido en dos reportes independientes:
  1. **Reporte de Horarios y Clases**: Turnos, alumnos inscriptos, estado de confirmación, clases dictadas y clases no dictadas.
  2. **Reporte de Pagos y Cuenta Corriente**: Historial de cargos, abonos realizados y saldos actuales por alumno.
