---
id: BKT-101
tipo: chore
prioridad: alta
temas: [triaje]
estado: todo
prompt: Usa el agente triager para hacer el triaje del Backlog
---

# Triaje del backlog

Antes de implementar nada, hay que hacer triaje del Backlog: leer cada ticket, comprobar en el código lo que dice, juntar los duplicados y decidir si está listo para implementarse. Es lo que hace la phase Triaje de la software factory cuando un issue recibe `agent:triage`.

**Cómo**
1. Pide al agente `triager`: «haz el triaje de los tickets» para todo el Backlog, o «haz el triaje del ticket BKT-103» para uno.
2. Revisa en el tablero lo que ha decidido y lee el triaje de cada ticket.

**Criterios**
- No queda ningún ticket en Backlog.
- Cada ticket de To Do lleva una etiqueta (`agent:implement`, `needs-a-human` o `agent:blocked`) y una sección `## Triaje` con ficheros y líneas.
- Los duplicados están en Done, con `duplicado_de`.
- El agente no ha tocado código: `git status` solo muestra cambios en `exercises/` y en las capturas de `public/evidencia/`.

**Para comentar**
¿Estás de acuerdo con cada veredicto? Un `agent:implement` que no dejarías pasar sin mirarlo es un `needs-a-human`.
