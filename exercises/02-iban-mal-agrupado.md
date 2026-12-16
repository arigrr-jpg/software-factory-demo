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

**Resultado actual**: `ES00 018 200 000 000 000 000 01`

**Resultado esperado**: `ES00 0182 0000 0000 0000 0001`, en bloques de cuatro desde el principio, como en los recibos y en cualquier otro banco.

**Criterios**
- El IBAN aparece en bloques de cuatro en todas las pantallas.
- Los bloques se cuentan siempre desde el primer carácter, sea cual sea el país; el último puede quedar más corto: `DE00123456789` → `DE00 1234 5678 9`.
- El test actual de `formatIban`, que da por buenos los bloques de tres, se sustituye por uno de bloques de cuatro; no queda ninguna variante de tres.
