# Diseño técnico — Tarjeta única balanceada en `/precios`
- Solo se modifica el bloque `items.length === 1` en `src/app/precios/page.tsx`.
- Se usa `md:grid-cols-12` (`md:col-span-7` para información y `md:col-span-5` para panel `bg-slate-50 border border-slate-200 rounded-xl` con precio y CTA `Reservar turno`), evitando bordes responsive sin override oscuro.
