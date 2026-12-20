# Proposal: Migración global de notificaciones de feedback a Sonner

## Why
- Actualmente los resultados transitorios de acciones (`success` / `error`) se renderizan como párrafos inline dentro de tarjetas y filas (ej. *"Estado revertido a Confirmado..."*), empujando el layout y saturando la interfaz, especialmente en móvil.

## What Changes
1. Instalar `sonner` y montar un único `<AppToaster />` adaptable al tema activo (`dark` / `light`, `richColors`, `closeButton`, `position="top-center"` para no tapar botones inferiores en móvil) en `src/app/layout.tsx`.
2. Crear hook/utilidad reutilizable `src/lib/use-action-toast.ts` (`useActionToast(state, options)`) que dispara `toast.success` / `toast.error` con título breve + `description` corta cuando cambia el estado devuelto por `useActionState`, sin duplicar toasts ni empujar el layout.
3. Migrar todos los mensajes inline transitorios de acciones a Sonner en:
   - `src/app/admin/horarios/schedule-admin-client.tsx` (marcar dictada, no dictada, revertir, quitar alumno, inscribir alumno, cupo, bloquear/desbloquear, eliminar turno, acciones por rango, plantilla semanal, generar franjas, recordatorios)
   - `src/app/admin/configuracion/config-client.tsx` (notificaciones a alumnos, avisos manuales, notificaciones al docente, recordatorio docente manual, configuración global)
   - `src/app/admin/alumnos/students-manager.tsx` (alta manual, edición, habilitar/pausar reservas, vincular padre/tutor, baja/reactivación/eliminación)
   - `src/app/admin/cuenta-corriente/ledger-admin-client.tsx` (registrar pago/adelanto, registrar deuda previa, anular movimiento)
   - `src/app/admin/precios/pricing-manager.tsx` (publicar tarifa, editar tarifa, contacto docente)
   - `src/app/admin/materias/subjects-manager.tsx` (crear/editar materia)
   - `src/app/admin/upcoming-session-notify-button.tsx` (notificar alumno desde Resumen)
   - `src/app/horarios/schedule-grid-client.tsx` (reservar turno)
   - `src/app/perfil/profile-form.tsx` y `src/app/onboarding/onboarding-form.tsx` (feedback global de guardado/error; manteniendo `<FieldError />` inline en cada input).
4. Mantener inline únicamente: validaciones por campo (`<FieldError />`), avisos persistentes críticos y estados vacíos.

## Impact
- 0 cambios de base de datos.
- Solo en rama `main` (sin alterar layouts de escritorio ni tocar `production`).
