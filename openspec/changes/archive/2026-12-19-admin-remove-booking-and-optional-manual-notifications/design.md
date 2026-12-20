# Design: admin-remove-booking-and-optional-manual-notifications

- `app_settings` agrega `notify_student_on_admin_add` (`false`) y `notify_student_on_admin_remove` (`false`).
- `removeStudentBookingSessionByAdmin(session_group_id)`: lee los datos de la sesión (alumno, correo, materia, fecha, rango horario) antes de borrar con `DELETE FROM bookings WHERE session_group_id = ... AND status IN ('booked', 'confirmed')` (como el admin tiene política RLS `Admins manage all bookings`, puede borrar directamente las reservas activas de esa sesión), revalida `/admin/horarios`, `/horarios`, `/mis-clases` y `/admin`, y solo envía correo si `notify_student_on_admin_remove === true` y el alumno tiene correo.
- `addStudentToSlotByAdmin`: luego de crear los bloques, verifica `notify_student_on_admin_add` y solo envía correo si está activo y el alumno tiene correo.
- `/admin/configuracion`: formulario dedicado dentro de la pestaña `Notificaciones a alumnos` con ambos checkboxes y su Server Action `updateAdminManualNotificationPrefsAction`.
