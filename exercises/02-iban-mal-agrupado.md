---
id: BKT-102
tipo: bug
temas: [iban, tests]
estado: backlog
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
