# Proposal: Urgencia visual en Próximas clases, tarjetas centradas y validación campo por campo con react-hook-form

## Why
- En `/admin` ("Próximas clases"), el docente necesita distinguir de inmediato las clases **urgentes de hoy** frente a las menos urgentes o de días futuros, con filtro **`Solo hoy`** activado por defecto.
- Las grillas con elementos impares (ej. 7 tarjetas de acceso rápido en `/admin` o tarifas en `/precios`) dejaban las últimas tarjetas alineadas a la izquierda en lugar de centradas.
- Varios formularios mostraban únicamente un mensaje global al enviar o el tooltip nativo del navegador en lugar de advertencias claras en rojo debajo de cada campo con error.

## What Changes
1. **Urgencia visual y filtro `Solo hoy` por defecto en `/admin`**:
   - Helper `classifyUpcomingSessionUrgency` (`HOY · URGENTE`, `HOY`, días futuros) con borde izquierdo semántico (rojo/ámbar/celeste).
   - Filtro rápido `Solo hoy` (por defecto) / `Todas` en `<UpcomingSessionsPanel />`.
2. **Centrado de tarjetas huérfanas**:
   - Usar `flex flex-wrap justify-center` con anchos de tercio/mitad en `/admin` (accesos rápidos) y `/precios` (cartelera de tarifas).
3. **Validación campo por campo con `react-hook-form`**:
   - Instalar `react-hook-form` y crear validadores compartidos en `src/lib/validations/forms.ts`.
   - Aplicar validación inline (borde rojo + mensaje en rojo debajo de cada input) en Onboarding/Perfil, Alumnos, Cuenta Corriente, Precios, Configuración y Horarios.

## Impact
- 0 cambios de base de datos.
- Solo en local y rama `main` (sin tocar `production`).
