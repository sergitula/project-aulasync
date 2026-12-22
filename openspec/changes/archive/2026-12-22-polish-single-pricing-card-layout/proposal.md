## Why
Cuando existe una única tarifa activa publicada en `/precios`, la distribución anterior concentraba descripción, condiciones y botón `Reservar turno` en la columna derecha mientras la izquierda quedaba liviana y con un divisor `md:border-slate-100` demasiado claro en modo oscuro.

## What Changes
- Reequilibrar en `src/app/precios/page.tsx` la tarjeta destacada para 1 sola tarifa activa (sin alterar la vista de 2 o más tarifas):
  - Columna izquierda (7/12): badge de tipo, título, descripción y recuadro de `Condiciones`.
  - Columna derecha (5/12): panel de precio destacado centrado (`Valor vigente`, monto grande con `/ hora`, nota `Sin cargo al reservar`) y botón `Reservar turno` bien separado debajo.
- Trabajo aplicado y publicado únicamente en `main`.
