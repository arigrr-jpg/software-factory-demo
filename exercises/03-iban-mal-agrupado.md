---
id: BKT-103
tipo: bug
temas: [iban, tests]
estado: todo
etiquetas: [agent:implement]
---

# El IBAN se muestra en bloques de tres caracteres

**Pasos**
1. Abre la portada.
2. Mira el IBAN de cualquier cuenta. Pasa lo mismo en la ficha de la cuenta.

**Resultado actual**: `ES0 001 820 000 …`

**Resultado esperado**: `ES00 0182 0000 …`, en bloques de cuatro, como en los recibos y en cualquier otro banco.

**Criterios**
- El IBAN aparece en bloques de cuatro en todas las pantallas.
- Un test cubre el formato para que no vuelva a pasar.

## Triaje

**Veredicto: `easy-call`.** Causa única, cambio de una línea y sin decisiones abiertas.

**Las afirmaciones se sostienen.** `formatIban` en `src/lib/money.ts:10-12` conserva los 4 primeros caracteres y agrupa el resto de 3 en 3 (`/.{1,3}/g`): `ES0001820000000000000001` sale como `ES00 018 200 000 …`. (El ejemplo del ticket, `ES0 001 820`, no es literal, pero el síntoma es el mismo.) Lo usan `src/components/AccountCard.astro:32` (portada) y `src/pages/accounts/[id].astro:56` (ficha).

**Ojo con el test.** `src/lib/money.test.ts:4-15` ya cubre `formatIban`, pero fija el comportamiento erróneo (bloques de tres). Hay que corregir los valores esperados, no añadir un test nuevo. Cambio previsto: agrupar todo el IBAN en bloques de cuatro, `iban.match(/.{1,4}/g)?.join(' ') ?? ''`, y esperar `ES00 0182 0000 0000 0000 0001`. Actualizar también el docblock de `formatIban`.

**Radio de impacto.** `money.ts`, `money.test.ts`; las dos pantallas lo heredan. `maskIban` (`•••• 001`) no cambia. Sin esquema ni migración. Los E2E no comprueban el texto del IBAN (`grep` sin coincidencias), pero conviene pasarlos.

**Puerta de doble sentido**: es solo formato de presentación, reversible.

**Duplicados cerrados sobre este ticket:** BKT-106 (misma causa, la ficha de la Cuenta Ahorro; aporta el contexto de que el recibo muestra bloques de cuatro).

### Preguntas abiertas

1. Ninguna: el formato en bloques de cuatro es el estándar y los tickets lo fijan.
