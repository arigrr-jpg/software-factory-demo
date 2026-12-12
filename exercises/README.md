# Ejercicios

Ejercicios propuestos para hacer con agentes sobre la app BKT Bank. Cada ejercicio es independiente.

Cada ejercicio es un ticket: su frontmatter lleva `id`, `tipo`, `temas`, `estado` (la columna del tablero) y, tras el triaje, sus `etiquetas` de la software factory. Se ven en `/tablero` con `npm run dev`; cada ticket tiene un botón que copia el prompt para Copilot, con el agente que hay que usar. Empieza por BKT-101, el triaje del Backlog.

1. [BKT-101 · Triaje del backlog](01-triaje.md)
2. [BKT-102 · El IBAN se muestra en bloques de tres caracteres](02-iban-mal-agrupado.md)
3. [BKT-103 · Huchas de ahorro](03-huchas-de-ahorro.md)
4. [BKT-104 · Quitar los comentarios del código](04-reubicar-comentarios.md)
5. [BKT-105 · Que los gastos se entiendan mejor](05-gastos-mas-claros.md)
6. [BKT-106 · El IBAN de la Cuenta Ahorro no coincide con el del recibo](06-iban-no-coincide-con-el-recibo.md)

## Cómo trabajar cada ticket

Los tickets están escritos como los escribiría el equipo de producto. Lo que es propio del taller va aquí.

- **BKT-102**: pide al agente que escriba primero un test de regresión que falle, y que el arreglo sea el mínimo: sin tocar más ficheros que la función y su test.
- **BKT-103**: la descripción deja abiertas varias decisiones (**Por decidir**). Cierra cada una en un plan con el agente `planner` antes de que se escriba código.
- **BKT-104**: hazlo en un outer loop.
  1. `npm run lint` lista los comentarios que quedan, con fichero y línea.
  2. El agente toma un fichero y decide qué hace con cada comentario según la tabla del ticket.
  3. Commit del fichero; el hook de pre-commit pasa `npm run check`.
  4. Vuelve al paso 1. El loop termina con 0 errores de lint.

  Para que el agente decida igual en cada vuelta, la tabla puede vivir en una skill además de en `CODING_STANDARDS.md`. Para comentar: el lint comprueba que no quedan comentarios, no que la información se conservó, y un agente llega a 0 errores borrándolo todo. ¿Quién revisa la lista de decisiones: la phase Review, una persona en el control humano o las dos?
