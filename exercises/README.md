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
- **BKT-104**: lánzalo de dos maneras, cada una en su propio worktree, y compáralas. Los dos prompts tocan los mismos ficheros: en la misma carpeta se pisan.
  1. **A · un solo prompt**: «En un worktree nuevo, `../bkt-104-implementer`, usa el agente implementer para implementar el ticket BKT-104». El agente decide cuándo ha terminado.
  2. **B · un outer loop con `/goal`**: «/goal en un worktree nuevo, `../bkt-104-goal`, implementa el ticket BKT-104». Tras cada vuelta se comprueba si el ticket se cumple y, si no, el agente sigue.
  3. **Comparad**: `/workshop-compare` mide los dos worktrees contra los criterios del ticket y los pone lado a lado.

  Usa esos nombres de worktree tal cual: `/workshop-compare` los busca así. Cada worktree sale de la rama en la que estás y necesita su propio `npm ci` en `app/`. Para comentar: el lint comprueba que no quedan comentarios, no que la información se conservó, y un agente llega a 0 errores borrándolo todo. ¿Quién revisa la lista de decisiones: la phase Review, una persona en el control humano o las dos?
