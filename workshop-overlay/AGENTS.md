# Workshop de desarrollo agéntico · BKT Bank

Repo del workshop: la teoría (`contenido/`, `docs/presentation/`), la práctica (`exercises/`) y la app BKT Bank (`app/`), sobre la que trabaja la software factory. Para trabajo dentro de `app/`, sigue `app/AGENTS.md`.

- Haz commit y push a `main` solo cuando se pida explícitamente; trabaja en una rama.
- Escribe en español.

## Glosario

`GLOSARIO.md` es el vocabulario canónico del workshop. Léelo antes de escribir teoría, slides, ejercicios, prompts o skills, y mantenlo en el mismo cambio:

- Escribe cada concepto con su término canónico. Si el texto usa una palabra de `_Evitar_`, cámbiala por el término.
- Cuando el texto introduzca un concepto que el glosario no tiene, añade la entrada en ese mismo cambio, con el formato del fichero: término en negrita, una o dos frases que dicen qué es, y `_Evitar_` con los sinónimos descartados.
- Los términos que vienen de las fuentes o de las herramientas en inglés se quedan en inglés; las excepciones están en el propio glosario (p. ej. **Agente**).
- Un término `_Provisional_` puede cambiar. Al renombrarlo, cambia todas sus apariciones en el repo en el mismo cambio y mueve el nombre viejo a `_Evitar_`.

El vocabulario de dominio de la app (cuentas, movimientos, tarjetas) va en el glosario de `app/`, nunca en `GLOSARIO.md`.

## Contenido

`contenido/fuentes/<slug>.md` guarda un resumen por fuente (artículo, vídeo o transcripción): enlace, autor, fecha, resumen en nuestras palabras y los términos del glosario que introduce. Cita como mucho frases cortas; el texto íntegro de la fuente se queda fuera del repo.

## Plan, spec e implementación

El flujo local son tres agentes en `.github/agents/` (enlazados desde `.claude/agents`). Cada uno lo lanza la persona; ningún agente lanza a otro. La sesión arranca con `planner`:

- `planner` acuerda el plan con `to-plan` (`.github/skills/to-plan`): propuestas numeradas antes de tocar código. En un ticket con `### Preguntas abiertas`, solo hace esas preguntas, escribe las respuestas en `### Respuestas` y pone `etiquetas: [agent:implement]`, así que el tablero pasa a ofrecer el prompt del `implementer`. Responder `spec` cierra el plan: `planner` escribe la spec con `to-spec` (`.github/skills/to-spec`) en español en `.scratch/<feature>/spec.md` (ignorado por git), te da el prompt del `implementer` y para.
- `implementer`, con una spec o un ticket, lo construye en una rama y hace commit con los checks en verde. No hace push ni abre pull request, y termina con el prompt del `reviewer`.
- `reviewer`, cuando tú quieras la revisión, revisa con `code-review` (`.github/skills/code-review`) desde `git merge-base main HEAD`, corrige lo que nadie tiene que decidir y te responde en el chat solo con las decisiones. Al final, la skill `review-report` (`.github/skills/review-report`) escribe el veredicto como una página HTML en `.scratch/` y la abre en el navegador. Sin revisión, el ticket se queda en `in-review`.

## Tickets y tablero

Los ejercicios de `exercises/` son los tickets del workshop; `BKT-NNN` en un prompt es el ticket con ese `id` en el frontmatter. En su frontmatter, `estado` es la columna del Kanban board, con los nombres de Jira (`backlog`, `todo`, `in-progress`, `in-review`, `done`), y `etiquetas` lleva las etiquetas de la software factory en GitHub (`agent:implement`, `needs-a-human`, `agent:blocked`). Un duplicado lleva además `duplicado_de`. `prompt`, opcional, es lo que copia el botón del tablero para Copilot, con el agente que hay que usar; si es una lista, cada prompt tiene su botón. Un ticket en `backlog` no tiene prompt: primero va el triaje. Después, por defecto, es `Usa el agente planner para planificar el ticket BKT-NNN` si el triaje deja `### Preguntas abiertas` que `### Respuestas` aún no contesta, y `Usa el agente implementer para implementar el ticket BKT-NNN` si no; en `in-review`, `Usa el agente reviewer para revisar el ticket BKT-NNN`. Las etiquetas no deciden la columna. El tablero está en `/tablero` con `npm run dev` en `app/`.

- El agente `triager` (`.github/agents/triager.agent.md`) hace el triaje de los tickets que le nombres («haz el triaje del ticket BKT-102») o, si no, todos los de `backlog` (lanzarlo equivale a poner `agent:triage` en un issue): agrupa, busca duplicados en el código y pasa cada uno a `todo` con `agent:implement`, `needs-a-human` o `agent:blocked`, y su comentario bajo `## Triaje`. Los duplicados van a `done`, y BKT-101, el ticket que pide el triaje, también cuando el Backlog queda vacío. Las capturas van a `app/public/evidencia/` y el tablero las muestra.
- Al planificar o implementar un ticket, pon `estado: in-progress` al empezar (el `planner` lo hace antes de planificar), `in-review` cuando el cambio tenga commit y pase a revisión, y `done` al terminar la revisión.
