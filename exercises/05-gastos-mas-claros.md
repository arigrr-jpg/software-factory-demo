---
id: BKT-105
tipo: feature
temas: [gastos]
estado: todo
etiquetas: [agent:blocked]
---

# Que los gastos se entiendan mejor

Los gastos del mes no se entienden. Mejorad la página para que se vean mejor.

## Triaje

**Veredicto: `blocked`.** El ticket no dice qué no se entiende; solo quien lo reportó puede aclararlo.

**No hay nada que comprobar.** «Los gastos del mes no se entienden» no nombra ninguna pantalla ni síntoma. Lo más cercano es la sección «Gasto por categoría» de la portada (`src/pages/index.astro:141-147`, componente `SpendingDonut`), alimentada por `spendingByCategory` (`src/lib/insights.ts:21-33`), que ignora la categoría interna `Ahorro` y agrupa por categoría. Puede referirse también a «Ingresos vs. gastos» (`index.astro:99`) o a la lista de movimientos de la ficha. No se puede saber cuál sin preguntar.

**Radio de impacto.** Depende de la lectura: `index.astro`, `SpendingDonut`, `insights.ts` y sus tests, y los E2E de la portada. Probablemente sin esquema, salvo que se pida otra agregación (p. ej. por mes). Doble sentido.

### Preguntas abiertas

1. ¿Qué pantalla o sección es «los gastos del mes»: el donut «Gasto por categoría», «Ingresos vs. gastos» u otra?
2. ¿Qué es exactamente lo que no se entiende (los números, las categorías, los colores, el periodo)?
3. ¿Qué debería poder responder el cliente al mirarla (cuánto gasté este mes, en qué, comparado con el anterior)?
4. ¿«Del mes» significa un mes concreto con selector, o basta con todo el periodo actual?
