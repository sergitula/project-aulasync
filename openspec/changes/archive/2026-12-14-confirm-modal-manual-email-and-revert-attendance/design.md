# Design: ConfirmModal reutilizable, correo manual y reversión de asistencia

## Decisiones Técnicas
1. **RPC `public.admin_revert_session_status(p_session_group_id uuid)`** (`SECURITY INVOKER`, `SET search_path = ''`):
   - Valida `private.is_admin()`.
   - Verifica que existan bloques de `p_session_group_id` en estado `taught` o `not_taught`.
   - Elimina cualquier registro en `public.ledger_entries` cuyo `booking_id` pertenezca a esa `session_group_id` y sea `entry_type = 'charge'`.
   - Actualiza los bloques `taught` y `not_taught` de esa `session_group_id` a `status = 'confirmed'`, `updated_at = now()`.
   - Retorna el número de bloques revertidos.
2. **Componente `src/components/confirm-modal.tsx`**:
   - Usa un portal/overlay con `role="dialog" aria-modal="true"`, cierre con tecla `Escape` y clic en el fondo, focus automático en el botón de cancelar o contenedor, y soporte para variantes `primary` (esmeralda), `warning` (ámbar) y `danger` (rojo).
   - Soporta `children` opcionales para formularios con motivo/checkbox (como anular movimiento con aviso por correo o eliminar turno con alumnos).
3. **Edición de correo en `updateStudentByAdmin`**:
   - Consulta primero `auth_user_id` del perfil destino; solo incluye `email` en el `UPDATE` cuando `auth_user_id IS NULL`. Valida formato y captura código `23505` (correo duplicado).
