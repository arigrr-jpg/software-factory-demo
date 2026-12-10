---
id: BKT-101
tipo: chore
prioridad: alta
temas: [explore]
estado: todo
prompt: Usa el agente explorer para explorar los tickets
---

# Explorar el backlog

Antes de implementar nada, hay que explorar el Backlog: leer cada ticket, comprobar en el código lo que dice, juntar los duplicados y decidir si está listo para implementarse. Es lo que hace la phase Explore de la software factory cuando un issue recibe `agent:explore`.

**Cómo**
1. Pide al agente `explorer`: «explora los tickets» para todo el Backlog, o «explora el ticket BKT-103» para uno.
2. Revisa en el tablero lo que ha decidido y lee la exploración de cada ticket.

**Criterios**
- No queda ningún ticket en Backlog.
- Cada ticket de To Do lleva una etiqueta (`agent:implement`, `needs-a-human` o `agent:blocked`) y una sección `## Exploración` con ficheros y líneas.
- Los duplicados están en Done, con `duplicado_de`.
- El agente no ha tocado código: `git status` solo muestra cambios en `exercises/`.

**Para comentar**
¿Estás de acuerdo con cada veredicto? Un `agent:implement` que no dejarías pasar sin mirarlo es un `needs-a-human`.
