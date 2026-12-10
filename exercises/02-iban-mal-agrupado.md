---
id: BKT-102
tipo: bug
prioridad: alta
temas: [iban, tests]
etiqueta: agent:explore
---

# Bug: IBAN mal agrupado

En la portada y en `/accounts/[id]`, el IBAN aparece en bloques de tres caracteres (`ES0 001 820 …`) en lugar de cuatro (`ES00 0182 …`).

**Criterios**
- Corrige `formatIban` en `src/lib/money.ts`.
- Añade un test unitario de regresión que falle antes del arreglo.
- Cambio mínimo: sin tocar otros ficheros salvo el test.
