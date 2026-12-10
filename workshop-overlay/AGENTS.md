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

El flujo local son tres agentes en `.github/agents/` (enlazados desde `.claude/agents`). La sesión arranca con `planner`, el único que habla con la persona:

- `planner` acuerda el plan con `to-plan` (`.github/skills/to-plan`): propuestas numeradas antes de tocar código. Responder `spec` o `implement` cierra el plan, y `planner` escribe la spec con `to-spec` (`.github/skills/to-spec`) en español en `.scratch/<feature>/spec.md` (ignorado por git).
- Con `implement`, `planner` lanza el subagente `implementer`, que construye la spec en una rama y hace commit con los checks en verde, y después el subagente `reviewer`, que revisa con `code-review` (`.github/skills/code-review`), corrige lo que nadie tiene que decidir y devuelve solo las decisiones.
