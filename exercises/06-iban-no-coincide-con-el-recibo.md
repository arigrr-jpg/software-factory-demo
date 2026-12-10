---
id: BKT-106
tipo: bug
temas: [cuentas]
estado: done
duplicado_de: BKT-103
---

# El IBAN de la Cuenta Ahorro no coincide con el del recibo

Una clienta ha ido a dar su IBAN a la empresa para domiciliar la nómina. En la ficha de la Cuenta Ahorro lo ve escrito de tres en tres caracteres, y en el recibo del banco viene de cuatro en cuatro. Le ha parecido que eran dos cuentas distintas y ha llamado al banco para preguntar cuál es la buena.

**Criterios**
- El IBAN se muestra igual que en el recibo.

## Triaje

Misma causa raíz que BKT-103 (`formatIban` agrupa de 3 en 3 en `src/lib/money.ts:10-12`, usado en la ficha `src/pages/accounts/[id].astro:56`), un único cambio los arregla.

Cerrado como duplicado de BKT-103.
