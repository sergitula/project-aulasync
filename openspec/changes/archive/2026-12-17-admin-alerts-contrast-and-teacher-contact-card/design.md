# Design: admin-alerts-contrast-and-teacher-contact-card

- **Base de datos**: `ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS teacher_display_name text NOT NULL DEFAULT 'Franco Tula', ADD COLUMN IF NOT EXISTS teacher_whatsapp text;`. Como `app_settings` ya cuenta con política RLS de lectura pública (`SELECT` para `anon` y `authenticated`) y escritura restringida a `admin`, no se requieren nuevas políticas RLS ni exponer `profiles`.
- **Contraste en `/admin`**: usar `bg-red-50/70 border-red-200 text-red-900` para alertas de clases sin cerrar y `bg-slate-50 border-slate-200` para mayores saldos pendientes, además de sumar `.bg-slate-50\/70` y `.bg-rose-50\/70` en `src/app/globals.css`.
- **WhatsApp link**: normalizar el número quitando todo carácter no numérico (`whatsapp.replace(/\D/g, "")`) para construir `https://wa.me/${digits}?text=${encodeURIComponent(...)}`.
